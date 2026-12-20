import { pool } from "../../db/db.js";
import type { CreateEventPayload, UpdateEventPayload } from "./event.interface.js";

const createAppError = (statusCode: number, message: string) => {
  const err = new Error(message) as Error & { statusCode: number };
  err.statusCode = statusCode;
  return err;
};

const parseId = (rawId: string): number => {
  if (!/^\d+$/.test(rawId)) {
    throw createAppError(400, "Invalid event id");
  }
  return Number(rawId);
};

const createEventIntoDB = async (organizerId: number, payload: CreateEventPayload) => {
  const title = payload.title?.trim();
  const description = payload.description?.trim();
  const category = payload.category?.trim();
  const location = payload.location?.trim();
  const date = payload.date;
  const totalSeats = Number(payload.total_seats);
  const price = Number(payload.price);

  if (!title || !description || !category || !location || !date) {
    throw createAppError(400, "All event fields are required");
  }

  if (Number.isNaN(Date.parse(date))) {
    throw createAppError(400, "Invalid event date");
  }

  if (!Number.isInteger(totalSeats) || totalSeats <= 0) {
    throw createAppError(400, "total_seats must be greater than 0");
  }

  if (Number.isNaN(price) || price < 0) {
    throw createAppError(400, "price must be 0 or greater");
  }

  const result = await pool.query(
    `INSERT INTO events (
      title, description, category, date, location,
      total_seats, available_seats, price, organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING *`,
    [title, description, category, date, location, totalSeats, price.toFixed(2), organizerId],
  );

  return result.rows[0];
};

const getAllEventsFromDB = async (search?: string) => {
  if (search && search.trim().length > 0) {
    const pattern = `%${search.trim()}%`;
    const result = await pool.query(
      `SELECT *
       FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [pattern],
    );
    return result.rows;
  }

  const result = await pool.query(
    `SELECT *
     FROM events
     ORDER BY created_at DESC`,
  );
  return result.rows;
};

const getSingleEventFromDB = async (rawId: string) => {
  const eventId = parseId(rawId);

  const eventResult = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [eventId],
  );

  const event = eventResult.rows[0];
  if (!event) {
    throw createAppError(404, "Event not found");
  }

  const organizerResult = await pool.query(
    `SELECT id, name, email FROM users WHERE id = $1`,
    [event.organizer_id],
  );

  return {
    ...event,
    organizer: organizerResult.rows[0] ?? null,
  };
};

const updateEventInDB = async (
  rawId: string,
  userId: number,
  payload: UpdateEventPayload,
) => {
  const eventId = parseId(rawId);

  const existingResult = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [eventId],
  );
  const existing = existingResult.rows[0];
  if (!existing) {
    throw createAppError(404, "Event not found");
  }

  if (existing.organizer_id !== userId) {
    throw createAppError(403, "Forbidden");
  }

  const setClauses: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (payload.title !== undefined) {
    const title = payload.title.trim();
    if (!title) throw createAppError(400, "title cannot be empty");
    setClauses.push(`title = $${idx++}`);
    values.push(title);
  }

  if (payload.description !== undefined) {
    const description = payload.description.trim();
    if (!description) throw createAppError(400, "description cannot be empty");
    setClauses.push(`description = $${idx++}`);
    values.push(description);
  }

  if (payload.category !== undefined) {
    const category = payload.category.trim();
    if (!category) throw createAppError(400, "category cannot be empty");
    setClauses.push(`category = $${idx++}`);
    values.push(category);
  }

  if (payload.date !== undefined) {
    if (Number.isNaN(Date.parse(payload.date))) {
      throw createAppError(400, "Invalid event date");
    }
    setClauses.push(`date = $${idx++}`);
    values.push(payload.date);
  }

  if (payload.location !== undefined) {
    const location = payload.location.trim();
    if (!location) throw createAppError(400, "location cannot be empty");
    setClauses.push(`location = $${idx++}`);
    values.push(location);
  }

  if (payload.price !== undefined) {
    const price = Number(payload.price);
    if (Number.isNaN(price) || price < 0) {
      throw createAppError(400, "price must be 0 or greater");
    }
    setClauses.push(`price = $${idx++}`);
    values.push(price.toFixed(2));
  }

  if (payload.total_seats !== undefined) {
    const newTotalSeats = Number(payload.total_seats);
    if (!Number.isInteger(newTotalSeats) || newTotalSeats <= 0) {
      throw createAppError(400, "total_seats must be greater than 0");
    }

    const soldResult = await pool.query(
      `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId],
    );
    const sold = Number(soldResult.rows[0]?.sold ?? 0);
    const nextAvailable = newTotalSeats - sold;

    if (nextAvailable < 0) {
      throw createAppError(
        400,
        "total_seats cannot be less than confirmed tickets already sold",
      );
    }

    setClauses.push(`total_seats = $${idx++}`);
    values.push(newTotalSeats);

    setClauses.push(`available_seats = $${idx++}`);
    values.push(nextAvailable);
  }

  if (setClauses.length === 0) {
    throw createAppError(400, "At least one updatable field is required");
  }

  values.push(eventId);
  const result = await pool.query(
    `UPDATE events
     SET ${setClauses.join(", ")}
     WHERE id = $${idx}
     RETURNING *`,
    values,
  );

  return result.rows[0];
};

const deleteEventFromDB = async (rawId: string, userId: number) => {
  const eventId = parseId(rawId);

  const existingResult = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [eventId],
  );
  const existing = existingResult.rows[0];
  if (!existing) {
    throw createAppError(404, "Event not found");
  }

  if (existing.organizer_id !== userId) {
    throw createAppError(403, "Forbidden");
  }

  const confirmedBookings = await pool.query(
    `SELECT id FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1`,
    [eventId],
  );
  if ((confirmedBookings.rowCount ?? 0) > 0) {
    throw createAppError(
      400,
      "Cannot delete an event that has confirmed bookings",
    );
  }

  await pool.query(`DELETE FROM events WHERE id = $1`, [eventId]);
  return null;
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventInDB,
  deleteEventFromDB,
};
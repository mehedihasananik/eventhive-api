import { pool } from "../../db/db.js";
import type { CreateBookingPayload } from "./booking.interface.js";

const createAppError = (statusCode: number, message: string) => {
  const err = new Error(message) as Error & { statusCode: number };
  err.statusCode = statusCode;
  return err;
};

const parseId = (rawId: string, label: string): number => {
  if (!/^\d+$/.test(rawId)) {
    throw createAppError(400, `Invalid ${label} id`);
  }
  return Number(rawId);
};

const createBookingIntoDB = async (
  attendeeId: number,
  payload: CreateBookingPayload,
) => {
  const eventId = Number(payload.event_id);
  const ticketsBooked = Number(payload.tickets_booked);

  if (!Number.isInteger(eventId) || eventId <= 0) {
    throw createAppError(400, "Valid event_id is required");
  }

  if (!Number.isInteger(ticketsBooked) || ticketsBooked <= 0) {
    throw createAppError(400, "tickets_booked must be at least 1");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      `SELECT id, date, price, available_seats, organizer_id
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [eventId],
    );

    const event = eventResult.rows[0];
    if (!event) {
      throw createAppError(404, "Event not found");
    }

    if (Number(event.organizer_id) === attendeeId) {
      throw createAppError(403, "Organizers cannot book their own events");
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw createAppError(400, "Cannot book tickets for an event that has already passed");
    }

    if (Number(event.available_seats) < ticketsBooked) {
      throw createAppError(400, "Insufficient available seats for this event");
    }

    const totalPrice = (Number(event.price) * ticketsBooked).toFixed(2);

    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1
       WHERE id = $2`,
      [ticketsBooked, eventId],
    );

    const bookingResult = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING *`,
      [eventId, attendeeId, ticketsBooked, totalPrice],
    );

    await client.query("COMMIT");
    return bookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
};

const getUserBookingsFromDB = async (userId: number) => {
  const result = await pool.query(
    `SELECT
       b.id,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at,
       json_build_object(
         'id', e.id,
         'title', e.title,
         'date', e.date,
         'location', e.location
       ) AS event
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [userId],
  );

  return result.rows;
};

const cancelBookingInDB = async (rawBookingId: string, userId: number) => {
  const bookingId = parseId(rawBookingId, "booking");
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const bookingResult = await client.query(
      `SELECT id, event_id, attendee_id, tickets_booked, status
       FROM bookings
       WHERE id = $1
       FOR UPDATE`,
      [bookingId],
    );

    const booking = bookingResult.rows[0];
    if (!booking) {
      throw createAppError(404, "Booking not found");
    }

    if (Number(booking.attendee_id) !== userId) {
      throw createAppError(403, "Forbidden");
    }

    if (booking.status === "cancelled") {
      throw createAppError(409, "Booking is already cancelled");
    }

    const eventResult = await client.query(
      `SELECT id, date
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [booking.event_id],
    );

    const event = eventResult.rows[0];
    if (event && new Date(event.date).getTime() <= Date.now()) {
      throw createAppError(400, "Cannot cancel a booking after the event has passed");
    }

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );

    const updatedBooking = await client.query(
      `UPDATE bookings
       SET status = 'cancelled'
       WHERE id = $1
       RETURNING *`,
      [bookingId],
    );

    await client.query("COMMIT");
    return updatedBooking.rows[0];
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
};

export const bookingService = {
  createBookingIntoDB,
  getUserBookingsFromDB,
  cancelBookingInDB,
};
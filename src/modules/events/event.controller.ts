import type { NextFunction, Request, Response } from "express";
import type { JwtAuthPayload } from "../../types/index.js";
import { eventService } from "./event.service.js";
import sendResponse from "../../utils/sendResponse.js";

type AuthRequest = Request & { user?: JwtAuthPayload };

const createEvent = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = await eventService.createEventIntoDB(req.user!.id, req.body);
    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Event created successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const getAllEvents = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const search =
      typeof req.query.search === "string" ? req.query.search : undefined;
    const data = await eventService.getAllEventsFromDB(search);
    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Events retrieved successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const getSingleEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id ?? "");
    const data = await eventService.getSingleEventFromDB(id);
    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Event retrieved successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const updateEvent = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id ?? "");
    const data = await eventService.updateEventInDB(id, req.user!.id, req.body);
    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Event updated successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const deleteEvent = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id ?? "");
    const data = await eventService.deleteEventFromDB(id, req.user!.id);
    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Event deleted successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
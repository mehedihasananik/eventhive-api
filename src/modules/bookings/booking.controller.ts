import type { NextFunction, Request, Response } from "express";
import type { JwtAuthPayload } from "../../types/index.js";
import { bookingService } from "./booking.service.js";
import sendResponse from "../../utils/sendResponse.js";

type AuthRequest = Request & { user?: JwtAuthPayload };

const createBooking = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = await bookingService.createBookingIntoDB(req.user!.id, req.body);
    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Tickets booked successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const getUserBookings = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = await bookingService.getUserBookingsFromDB(req.user!.id);
    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Bookings retrieved successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const cancelBooking = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id ?? "");
    const data = await bookingService.cancelBookingInDB(id, req.user!.id);
    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Booking cancelled successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
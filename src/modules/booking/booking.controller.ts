import { RequestHandler } from "express";
import { AppError } from "../../utils/AppError";
import { parsePositiveIntId, sendSuccess } from "../../utils/response";
import { bookingService } from "./booking.service";

const bookTickets: RequestHandler = async (req, res, next) => {
  try {
    const { event_id, tickets_booked } = req.body;
    const result = await bookingService.bookTickets(
      req.user!.id,
      event_id,
      tickets_booked,
    );
    sendSuccess(res, 201, "Tickets booked successfully", result);
  } catch (error) {
    next(error);
  }
};

const getUserBookings: RequestHandler = async (req, res, next) => {
  try {
    const result = await bookingService.getUserBookings(req.user!.id);
    sendSuccess(res, 200, "Bookings retrieved successfully", result);
  } catch (error) {
    next(error);
  }
};

const cancelBooking: RequestHandler = async (req, res, next) => {
  try {
    const id = parsePositiveIntId(String(req.params.id));
    if (!id) {
      throw new AppError(400, "Invalid booking id");
    }
    const result = await bookingService.cancelBooking(id, req.user!.id);
    sendSuccess(res, 200, "Booking cancelled successfully", result);
  } catch (error) {
    next(error);
  }
};

export const bookingController: {
  bookTickets: RequestHandler;
  getUserBookings: RequestHandler;
  cancelBooking: RequestHandler;
} = {
  bookTickets,
  getUserBookings,
  cancelBooking,
};

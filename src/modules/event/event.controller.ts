import { RequestHandler } from "express";
import { AppError } from "../../utils/AppError";
import { parsePositiveIntId, sendSuccess } from "../../utils/response";
import { eventService } from "./event.service";

const createEvent: RequestHandler = async (req, res, next) => {
  try {
    const result = await eventService.createEvent(req.user!.id, req.body);
    sendSuccess(res, 201, "Event created successfully", result);
  } catch (error) {
    next(error);
  }
};

const getEvents: RequestHandler = async (req, res, next) => {
  try {
    const search =
      typeof req.query.search === "string" ? req.query.search : undefined;
    const result = await eventService.getEvents(search);
    sendSuccess(res, 200, "Events retrieved successfully", result);
  } catch (error) {
    next(error);
  }
};

const getEventById: RequestHandler = async (req, res, next) => {
  try {
    const id = parsePositiveIntId(String(req.params.id));
    if (!id) {
      throw new AppError(400, "Invalid event id");
    }
    const result = await eventService.getEventById(id);
    sendSuccess(res, 200, "Event retrieved successfully", result);
  } catch (error) {
    next(error);
  }
};

const updateEvent: RequestHandler = async (req, res, next) => {
  try {
    const id = parsePositiveIntId(String(req.params.id));
    if (!id) {
      throw new AppError(400, "Invalid event id");
    }
    const result = await eventService.updateEvent(id, req.user!.id, req.body);
    sendSuccess(res, 200, "Event updated successfully", result);
  } catch (error) {
    next(error);
  }
};

const deleteEvent: RequestHandler = async (req, res, next) => {
  try {
    const id = parsePositiveIntId(String(req.params.id));
    if (!id) {
      throw new AppError(400, "Invalid event id");
    }
    await eventService.deleteEvent(id, req.user!.id);
    sendSuccess(res, 200, "Event deleted successfully", null);
  } catch (error) {
    next(error);
  }
};

export const eventController: {
  createEvent: RequestHandler;
  getEvents: RequestHandler;
  getEventById: RequestHandler;
  updateEvent: RequestHandler;
  deleteEvent: RequestHandler;
} = {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};

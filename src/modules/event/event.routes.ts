import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware";
// import { validateBody } from "../../middlewares/validate.middleware";
import { eventController } from "./event.controller";
// import { createEventSchema, updateEventSchema } from "./event.validation";

const eventRouter: Router = Router();

eventRouter.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.authorizedRole("organizer"),

  eventController.createEvent,
);

eventRouter.get("/", eventController.getEvents);
eventRouter.get("/:id", eventController.getEventById);

eventRouter.patch(
  "/:id",
  authMiddleware.verifyToken,
  authMiddleware.authorizedRole("organizer"),

  eventController.updateEvent,
);

eventRouter.delete(
  "/:id",
  authMiddleware.verifyToken,
  authMiddleware.authorizedRole("organizer"),
  eventController.deleteEvent,
);

export default eventRouter;

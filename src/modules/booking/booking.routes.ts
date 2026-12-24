import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware";
// import { validateBody } from "../../middlewares/validate.middleware";
import { bookingController } from "./booking.controller";
// import { createBookingSchema } from "./booking.validation";

const bookingRouter: Router = Router();

bookingRouter.use(authMiddleware.verifyToken);

bookingRouter.post(
  "/",

  bookingController.bookTickets,
);

bookingRouter.get("/", bookingController.getUserBookings);

bookingRouter.patch("/:id/cancel", bookingController.cancelBooking);

export default bookingRouter;

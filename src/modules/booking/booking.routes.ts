import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware";

import { bookingController } from "./booking.controller";

const bookingRouter: Router = Router();

bookingRouter.use(authMiddleware.verifyToken);

bookingRouter.post(
  "/",

  bookingController.bookTickets,
);

bookingRouter.get("/", bookingController.getUserBookings);

bookingRouter.patch("/:id/cancel", bookingController.cancelBooking);

export default bookingRouter;

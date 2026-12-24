import express, { Application } from "express";
const app: Application = express();
import cors from "cors";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware";

import authRouter from "./modules/auth/auth.routes";

import eventRouter from "./modules/event/event.routes";
import bookingRouter from "./modules/booking/booking.routes";

app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "EventHive API is running",
    data: null,
  });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;

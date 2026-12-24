"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/server.ts
var server_exports = {};
__export(server_exports, {
  default: () => server_default
});
module.exports = __toCommonJS(server_exports);

// src/app.ts
var import_express4 = __toESM(require("express"), 1);
var import_cors = __toESM(require("cors"), 1);

// src/utils/AppError.ts
var AppError = class extends Error {
  statusCode;
  errors;
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    if (errors !== void 0) {
      this.errors = errors;
    }
    Object.setPrototypeOf(this, new.target.prototype);
  }
};

// src/middlewares/error.middleware.ts
var notFoundHandler = (_req, _res, next) => {
  next(new AppError(404, "Route not found"));
};
var errorHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...err.errors ? { errors: err.errors } : {}
    });
    return;
  }
  if (err && typeof err === "object" && "code" in err) {
    const pgErr = err;
    if (pgErr.code === "23505") {
      res.status(409).json({
        success: false,
        message: "Resource already exists"
      });
      return;
    }
    if (pgErr.code === "22P02") {
      res.status(400).json({
        success: false,
        message: "Invalid input syntax"
      });
      return;
    }
  }
  console.error("Unhandled error:", err);
  res.status(500).json({
    success: false,
    message: "Internal server error"
  });
};

// src/modules/auth/auth.routes.ts
var import_express = require("express");

// src/utils/response.ts
var sendSuccess = (res, statusCode, message, data) => {
  res.status(statusCode).json({
    success: true,
    message,
    data
  });
};
var parsePositiveIntId = (rawId) => {
  if (!/^\d+$/.test(rawId)) return null;
  const parsed = Number(rawId);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};

// src/config/db.ts
var import_pg = __toESM(require("pg"), 1);

// src/config/index.ts
var import_dotenv = __toESM(require("dotenv"), 1);
var import_path = __toESM(require("path"), 1);
import_dotenv.default.config({ path: import_path.default.join(process.cwd(), ".env") });
var config = {
  port: process.env.PORT,
  nodeEnv: process.env.NODE_ENV,
  connectionString: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET
};
var config_default = config;

// src/config/db.ts
var { Pool } = import_pg.default;
var pool = new Pool({ connectionString: config_default.connectionString });

// src/utils/jwtHelper.ts
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);
var generateToken = (payload) => {
  return import_jsonwebtoken.default.sign(payload, config_default.jwtSecret, { expiresIn: "1d" });
};
var verifyToken = (token) => {
  return import_jsonwebtoken.default.verify(token, config_default.jwtSecret);
};
var jwtHelpers = { generateToken, verifyToken };

// src/utils/passwordHelpers.ts
var import_bcrypt = __toESM(require("bcrypt"), 1);
var hashPassword = async (plainPassword) => {
  return await import_bcrypt.default.hash(plainPassword, 8);
};
var compareHash = async (plainPassword, hashPassword2) => {
  return await import_bcrypt.default.compare(plainPassword, hashPassword2);
};
var passwordHelpers = {
  hashPassword,
  compareHash
};

// src/modules/auth/auth.service.ts
var signup = async (payload) => {
  const { name, email, password, role = "attendee" } = payload;
  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [
    email
  ]);
  if (existing.rows.length > 0) {
    throw new AppError(409, "Email already registered");
  }
  const hashedPassword = await passwordHelpers.hashPassword(password);
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role]
  );
  return result.rows[0];
};
var login = async (payload) => {
  const { email, password } = payload;
  const result = await pool.query(
    "SELECT id, name, email, password, role FROM users WHERE email = $1",
    [email]
  );
  const user = result.rows[0];
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }
  const isMatch = await passwordHelpers.compareHash(password, user.password);
  if (!isMatch) {
    throw new AppError(401, "Invalid email or password");
  }
  const token = jwtHelpers.generateToken({ id: user.id, role: user.role });
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
};
var authService = { signup, login };

// src/modules/auth/auth.controller.ts
var signup2 = async (req, res, next) => {
  try {
    const result = await authService.signup(req.body);
    sendSuccess(res, 201, "User registered successfully", result);
  } catch (error) {
    next(error);
  }
};
var login2 = async (req, res, next) => {
  try {
    const result = await authService.login(req.body);
    sendSuccess(res, 200, "Login successful", result);
  } catch (error) {
    next(error);
  }
};
var authController = { signup: signup2, login: login2 };

// src/modules/auth/auth.routes.ts
var authRouter = (0, import_express.Router)();
authRouter.post("/signup", authController.signup);
authRouter.post("/login", authController.login);
var auth_routes_default = authRouter;

// src/modules/event/event.routes.ts
var import_express2 = require("express");

// src/middlewares/auth.middleware.ts
var verifyToken2 = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    throw new Error("access denied ,Token not found");
  }
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : authHeader.trim();
  try {
    const decoded = jwtHelpers.verifyToken(token);
    console.log({ decoded });
    req.user = decoded;
    next();
  } catch {
    throw new Error("Invalied or expired token");
  }
};
var authorizedRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new Error("forbidden access");
    }
    next();
  };
};
var authMiddleware = {
  verifyToken: verifyToken2,
  authorizedRole
};

// src/modules/event/event.service.ts
var createEvent = async (organizerId, payload) => {
  const { title, description, category, date, location, total_seats, price } = payload;
  const result = await pool.query(
    `INSERT INTO events
      (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at`,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizerId
    ]
  );
  return result.rows[0];
};
var getEvents = async (search) => {
  if (search && search.trim().length > 0) {
    const result2 = await pool.query(
      `SELECT id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at
       FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [`%${search.trim()}%`]
    );
    return result2.rows;
  }
  const result = await pool.query(
    `SELECT id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at
     FROM events
     ORDER BY created_at DESC`
  );
  return result.rows;
};
var getEventById = async (eventId) => {
  const result = await pool.query(
    `SELECT
       e.id, e.title, e.description, e.category, e.date, e.location,
       e.total_seats, e.available_seats, e.price, e.organizer_id,
       e.created_at, e.updated_at,
       u.id AS org_id, u.name AS org_name, u.email AS org_email
     FROM events e
     JOIN users u ON e.organizer_id = u.id
     WHERE e.id = $1`,
    [eventId]
  );
  const row = result.rows[0];
  if (!row) {
    throw new AppError(404, "Event not found");
  }
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.org_id,
      name: row.org_name,
      email: row.org_email
    },
    created_at: row.created_at,
    updated_at: row.updated_at
  };
};
var updateEvent = async (eventId, organizerId, payload) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existingResult = await client.query(
      "SELECT id, organizer_id, total_seats, available_seats FROM events WHERE id = $1 FOR UPDATE",
      [eventId]
    );
    const existing = existingResult.rows[0];
    if (!existing) {
      throw new AppError(404, "Event not found");
    }
    if (Number(existing.organizer_id) !== organizerId) {
      throw new AppError(403, "Forbidden: You can only update your own events");
    }
    const fields = [];
    const values = [];
    let paramIndex = 1;
    const directFields = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "price"
    ];
    for (const key of directFields) {
      if (payload[key] !== void 0) {
        fields.push(`${key} = $${paramIndex++}`);
        values.push(payload[key]);
      }
    }
    if (payload.total_seats !== void 0) {
      const soldResult = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [eventId]
      );
      const sold = soldResult.rows[0].sold;
      const newAvailable = payload.total_seats - sold;
      if (newAvailable < 0) {
        throw new AppError(
          400,
          "total_seats cannot be less than tickets already sold"
        );
      }
      fields.push(`total_seats = $${paramIndex++}`);
      values.push(payload.total_seats);
      fields.push(`available_seats = $${paramIndex++}`);
      values.push(newAvailable);
    }
    if (fields.length === 0) {
      throw new AppError(400, "At least one field must be provided for update");
    }
    fields.push("updated_at = NOW()");
    values.push(eventId);
    const updateResult = await client.query(
      `UPDATE events
       SET ${fields.join(", ")}
       WHERE id = $${paramIndex}
       RETURNING id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at`,
      values
    );
    await client.query("COMMIT");
    return updateResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var deleteEvent = async (eventId, organizerId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existingResult = await client.query(
      "SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE",
      [eventId]
    );
    const existing = existingResult.rows[0];
    if (!existing) {
      throw new AppError(404, "Event not found");
    }
    if (Number(existing.organizer_id) !== organizerId) {
      throw new AppError(403, "Forbidden: You can only delete your own events");
    }
    const confirmedBookings = await client.query(
      "SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1",
      [eventId]
    );
    if (confirmedBookings.rows.length > 0) {
      throw new AppError(400, "Cannot delete event with confirmed bookings");
    }
    await client.query("DELETE FROM events WHERE id = $1", [eventId]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var eventService = {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent
};

// src/modules/event/event.controller.ts
var createEvent2 = async (req, res, next) => {
  try {
    const result = await eventService.createEvent(req.user.id, req.body);
    sendSuccess(res, 201, "Event created successfully", result);
  } catch (error) {
    next(error);
  }
};
var getEvents2 = async (req, res, next) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search : void 0;
    const result = await eventService.getEvents(search);
    sendSuccess(res, 200, "Events retrieved successfully", result);
  } catch (error) {
    next(error);
  }
};
var getEventById2 = async (req, res, next) => {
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
var updateEvent2 = async (req, res, next) => {
  try {
    const id = parsePositiveIntId(String(req.params.id));
    if (!id) {
      throw new AppError(400, "Invalid event id");
    }
    const result = await eventService.updateEvent(id, req.user.id, req.body);
    sendSuccess(res, 200, "Event updated successfully", result);
  } catch (error) {
    next(error);
  }
};
var deleteEvent2 = async (req, res, next) => {
  try {
    const id = parsePositiveIntId(String(req.params.id));
    if (!id) {
      throw new AppError(400, "Invalid event id");
    }
    await eventService.deleteEvent(id, req.user.id);
    sendSuccess(res, 200, "Event deleted successfully", null);
  } catch (error) {
    next(error);
  }
};
var eventController = {
  createEvent: createEvent2,
  getEvents: getEvents2,
  getEventById: getEventById2,
  updateEvent: updateEvent2,
  deleteEvent: deleteEvent2
};

// src/modules/event/event.routes.ts
var eventRouter = (0, import_express2.Router)();
eventRouter.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.authorizedRole("organizer"),
  eventController.createEvent
);
eventRouter.get("/", eventController.getEvents);
eventRouter.get("/:id", eventController.getEventById);
eventRouter.patch(
  "/:id",
  authMiddleware.verifyToken,
  authMiddleware.authorizedRole("organizer"),
  eventController.updateEvent
);
eventRouter.delete(
  "/:id",
  authMiddleware.verifyToken,
  authMiddleware.authorizedRole("organizer"),
  eventController.deleteEvent
);
var event_routes_default = eventRouter;

// src/modules/booking/booking.routes.ts
var import_express3 = require("express");

// src/modules/booking/booking.service.ts
var bookTickets = async (attendeeId, eventId, ticketsBooked) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      "SELECT id, organizer_id, date, available_seats, price FROM events WHERE id = $1 FOR UPDATE",
      [eventId]
    );
    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (Number(event.organizer_id) === attendeeId) {
      throw new AppError(403, "Organizers cannot book their own events");
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot book tickets for an event that already passed"
      );
    }
    if (Number(event.available_seats) < ticketsBooked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }
    const totalPrice = (Number(event.price) * ticketsBooked).toFixed(2);
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1, updated_at = NOW()
       WHERE id = $2`,
      [ticketsBooked, eventId]
    );
    const bookingResult = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [eventId, attendeeId, ticketsBooked, totalPrice]
    );
    await client.query("COMMIT");
    return bookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var getUserBookings = async (attendeeId) => {
  const result = await pool.query(
    `SELECT
       b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
       e.id AS event_id, e.title AS event_title, e.date AS event_date, e.location AS event_location
     FROM bookings b
     JOIN events e ON b.event_id = e.id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [attendeeId]
  );
  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at
  }));
};
var cancelBooking = async (bookingId, attendeeId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const bookingResult = await client.query(
      `SELECT
         b.id, b.event_id, b.attendee_id, b.tickets_booked, b.status,
         e.date AS event_date
       FROM bookings b
       JOIN events e ON b.event_id = e.id
       WHERE b.id = $1
       FOR UPDATE OF b, e`,
      [bookingId]
    );
    const booking = bookingResult.rows[0];
    if (!booking) {
      throw new AppError(404, "Booking not found");
    }
    if (Number(booking.attendee_id) !== attendeeId) {
      throw new AppError(403, "Forbidden: Booking belongs to another user");
    }
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }
    if (new Date(booking.event_date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot cancel a booking after the event has started"
      );
    }
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );
    const updatedResult = await client.query(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [bookingId]
    );
    await client.query("COMMIT");
    return updatedResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var bookingService = {
  bookTickets,
  getUserBookings,
  cancelBooking
};

// src/modules/booking/booking.controller.ts
var bookTickets2 = async (req, res, next) => {
  try {
    const { event_id, tickets_booked } = req.body;
    const result = await bookingService.bookTickets(
      req.user.id,
      event_id,
      tickets_booked
    );
    sendSuccess(res, 201, "Tickets booked successfully", result);
  } catch (error) {
    next(error);
  }
};
var getUserBookings2 = async (req, res, next) => {
  try {
    const result = await bookingService.getUserBookings(req.user.id);
    sendSuccess(res, 200, "Bookings retrieved successfully", result);
  } catch (error) {
    next(error);
  }
};
var cancelBooking2 = async (req, res, next) => {
  try {
    const id = parsePositiveIntId(String(req.params.id));
    if (!id) {
      throw new AppError(400, "Invalid booking id");
    }
    const result = await bookingService.cancelBooking(id, req.user.id);
    sendSuccess(res, 200, "Booking cancelled successfully", result);
  } catch (error) {
    next(error);
  }
};
var bookingController = {
  bookTickets: bookTickets2,
  getUserBookings: getUserBookings2,
  cancelBooking: cancelBooking2
};

// src/modules/booking/booking.routes.ts
var bookingRouter = (0, import_express3.Router)();
bookingRouter.use(authMiddleware.verifyToken);
bookingRouter.post(
  "/",
  bookingController.bookTickets
);
bookingRouter.get("/", bookingController.getUserBookings);
bookingRouter.patch("/:id/cancel", bookingController.cancelBooking);
var booking_routes_default = bookingRouter;

// src/app.ts
var app = (0, import_express4.default)();
app.use((0, import_cors.default)({ origin: "http://localhost:3000" }));
app.use(import_express4.default.json());
app.use(import_express4.default.urlencoded({ extended: true }));
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "EventHive API is running",
    data: null
  });
});
app.use("/api/v1/auth", auth_routes_default);
app.use("/api/v1/events", event_routes_default);
app.use("/api/v1/bookings", booking_routes_default);
app.use(notFoundHandler);
app.use(errorHandler);
var app_default = app;

// src/config/initDb.ts
var createTableQuery = `

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(100) NOT NULL,
  date TIMESTAMPTZ NOT NULL,
  location VARCHAR(255) NOT NULL,
  total_seats INTEGER NOT NULL CHECK (total_seats > 0),
  available_seats INTEGER NOT NULL CHECK (available_seats >= 0 AND available_seats <= total_seats),
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  organizer_id INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  attendee_id INTEGER NOT NULL REFERENCES users(id),
  tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
  total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);



`;
var initDatabase = async () => {
  await pool.query(createTableQuery);
  console.log("database table created");
};

// src/server.ts
var startServer = async () => {
  const time = await pool.query("select NOW()");
  console.log("database connected successfully on :", time.rows[0].now);
  initDatabase();
  if (!process.env.VERCEL) {
    app_default.listen(config_default.port, () => {
      console.log(`Example app listening on port ${config_default.port}`);
    });
  }
};
startServer();
var server_default = app_default;
//# sourceMappingURL=server.cjs.map
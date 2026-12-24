import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";

const bookTickets = async (
  attendeeId: number,
  eventId: number,
  ticketsBooked: number,
) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      "SELECT id, organizer_id, date, available_seats, price FROM events WHERE id = $1 FOR UPDATE",
      [eventId],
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
        "Cannot book tickets for an event that already passed",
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
      [ticketsBooked, eventId],
    );

    const bookingResult = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [eventId, attendeeId, ticketsBooked, totalPrice],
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

const getUserBookings = async (attendeeId: number) => {
  const result = await pool.query(
    `SELECT
       b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
       e.id AS event_id, e.title AS event_title, e.date AS event_date, e.location AS event_location
     FROM bookings b
     JOIN events e ON b.event_id = e.id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [attendeeId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBooking = async (bookingId: number, attendeeId: number) => {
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
      [bookingId],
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
        "Cannot cancel a booking after the event has started",
      );
    }

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );

    const updatedResult = await client.query(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [bookingId],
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

export const bookingService = {
  bookTickets,
  getUserBookings,
  cancelBooking,
};

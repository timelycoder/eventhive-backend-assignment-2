import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { CreateEventInput, UpdateEventInput } from "./event.interface";

const createEvent = async (organizerId: number, payload: CreateEventInput) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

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
      organizerId,
    ],
  );

  return result.rows[0];
};

const getEvents = async (search?: string) => {
  if (search && search.trim().length > 0) {
    const result = await pool.query(
      `SELECT id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at
       FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [`%${search.trim()}%`],
    );
    return result.rows;
  }

  const result = await pool.query(
    `SELECT id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at
     FROM events
     ORDER BY created_at DESC`,
  );
  return result.rows;
};

const getEventById = async (eventId: number) => {
  const result = await pool.query(
    `SELECT
       e.id, e.title, e.description, e.category, e.date, e.location,
       e.total_seats, e.available_seats, e.price, e.organizer_id,
       e.created_at, e.updated_at,
       u.id AS org_id, u.name AS org_name, u.email AS org_email
     FROM events e
     JOIN users u ON e.organizer_id = u.id
     WHERE e.id = $1`,
    [eventId],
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
      email: row.org_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

const updateEvent = async (
  eventId: number,
  organizerId: number,
  payload: UpdateEventInput,
) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const existingResult = await client.query(
      "SELECT id, organizer_id, total_seats, available_seats FROM events WHERE id = $1 FOR UPDATE",
      [eventId],
    );
    const existing = existingResult.rows[0];

    if (!existing) {
      throw new AppError(404, "Event not found");
    }

    if (Number(existing.organizer_id) !== organizerId) {
      throw new AppError(403, "Forbidden: You can only update your own events");
    }

    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    const directFields: Array<keyof UpdateEventInput> = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "price",
    ];

    for (const key of directFields) {
      if (payload[key] !== undefined) {
        fields.push(`${key} = $${paramIndex++}`);
        values.push(payload[key]);
      }
    }

    if (payload.total_seats !== undefined) {
      const soldResult = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [eventId],
      );
      const sold: number = soldResult.rows[0].sold;
      const newAvailable = payload.total_seats - sold;

      if (newAvailable < 0) {
        throw new AppError(
          400,
          "total_seats cannot be less than tickets already sold",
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
      values,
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

const deleteEvent = async (eventId: number, organizerId: number) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const existingResult = await client.query(
      "SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE",
      [eventId],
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
      [eventId],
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

export const eventService = {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};

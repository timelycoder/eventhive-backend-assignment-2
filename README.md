# EventHive Backend (Assignment 2)

Express 5, TypeScript, and PostgreSQL backend for EventHive.

## Setup
pnpm install
pnpm run build

## Environment Variables
- DATABASE_URL
- JWT_SECRET
- JWT_EXPIRES_IN

## Endpoints
- GET / — Health check
- POST /api/v1/auth/signup, POST /api/v1/auth/login
- GET /api/v1/events
- GET /api/v1/bookings (Auth required)

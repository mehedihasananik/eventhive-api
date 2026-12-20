# EventHive API

EventHive is a modular backend REST API for managing community events, role-based event organization, seat-tracked ticket reservations, and transactional booking cancellations. It is built with Node.js, Express, TypeScript (strict mode), and PostgreSQL using raw parameterized queries via `pg` (`Pool`).

## Links & Submission Status

- **Live Deployment URL:** Pending (to be added after deployment)
- **Technical Interview Video:** Pending (to be added after recording)

## Tech Stack

- **Runtime:** Node.js (LTS)
- **Language:** TypeScript (strict mode, ESNext / bundler module resolution)
- **Framework:** Express
- **Database:** PostgreSQL (Neon serverless / `pg` `Pool`, raw parameterized SQL)
- **Validation:** Zod + custom validation middleware
- **Authentication & Security:** JWT (`jsonwebtoken`), `bcryptjs`, CORS, cookie-parser, centralized error handling (`AppError` / `globalErrorHandler`)

## Project Structure

```text
├── README.md
├── .env.example
├── package.json
├── tsconfig.json
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   └── env.ts
    ├── db/
    │   └── index.ts
    ├── middleware/
    │   ├── auth.ts
    │   ├── globalErrorHandler.ts
    │   ├── logger.ts
    │   └── validate.ts
    ├── types/
    │   ├── index.ts
    │   └── index.d.ts
    ├── utils/
    │   ├── AppError.ts
    │   └── sendResponse.ts
    └── modules/
        ├── auth/
        │   ├── auth.interface.ts
        │   ├── auth.service.ts
        │   ├── auth.controller.ts
        │   └── auth.route.ts
        ├── events/
        │   ├── event.interface.ts
        │   ├── event.service.ts
        │   ├── event.controller.ts
        │   └── event.route.ts
        └── bookings/
            ├── booking.interface.ts
            ├── booking.service.ts
            ├── booking.controller.ts
            └── booking.route.ts
```

## Setup Instructions

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd eventhive-api
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in your PostgreSQL connection string and JWT secret:
   ```bash
   cp .env.example .env
   ```

4. **Type-check and run in development**
   ```bash
   npx tsc --noEmit
   npm run dev
   ```
   `initDb()` runs on startup to initialize/verify the `users`, `events`, and `bookings` tables, indexes, constraints, and triggers.

5. **Build and run for production**
   ```bash
   npm run build
   npm start
   ```

## Environment Variables (`.env.example`)

```env
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
JWT_SECRET=replace_with_a_strong_secret
JWT_EXPIRES_IN=7d
PORT=5000
```

## Authentication & Roles

- **Roles:** `attendee` (default) and `organizer`.
- **Header format:** Protected routes accept either `Authorization: Bearer <JWT_TOKEN>` or `Authorization: <JWT_TOKEN>`.
- **JWT payload:** `{ "id": <user_id>, "role": "<role>" }`.
- **Access rules:**
  - Missing, malformed, expired, or invalid token returns `401`.
  - Valid token with insufficient role or ownership mismatch returns `403`.
  - Missing resources return `404`.

## Response Format

Success:
```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    { "field": "tickets_booked", "message": "Must be at least 1" }
  ]
}
```

## API Endpoints

### Authentication

#### 1. User Registration
- **Endpoint:** `POST /api/v1/auth/signup`
- **Access:** Public
- **Body:**
  ```json
  {
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "password": "securePassword123",
    "role": "organizer"
  }
  ```
- **Success (`201 Created`):** Returns created user fields (`id`, `name`, `email`, `role`, `created_at`, `updated_at`) without `password`.
- **Errors:** `400` validation failure, `409` email already registered.

#### 2. User Login
- **Endpoint:** `POST /api/v1/auth/login`
- **Access:** Public
- **Body:**
  ```json
  {
    "email": "sarah@eventhive.com",
    "password": "securePassword123"
  }
  ```
- **Success (`200 OK`):** Returns `token` and `user` object.
- **Errors:** `400` validation failure, `401` invalid email or password.

### Events

#### 3. Create Event
- **Endpoint:** `POST /api/v1/events`
- **Access:** Protected (`organizer` only)
- **Body:**
  ```json
  {
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "price": 1500.00
  }
  ```
- **Success (`201 Created`):** Returns created event with `available_seats` initialized to `total_seats` and `organizer_id` taken from `req.user.id`.
- **Errors:** `400`, `401`, `403`.

#### 4. Get All Events
- **Endpoint:** `GET /api/v1/events` (optional `?search=<term>`)
- **Access:** Public
- **Behavior:** Case-insensitive `ILIKE` match on `title` or `description` when `search` is provided; otherwise returns all events ordered by `created_at DESC`.
- **Success (`200 OK`):** Array of events in `data` (`[]` if none match).

#### 5. Get Single Event by ID
- **Endpoint:** `GET /api/v1/events/:id`
- **Access:** Public
- **Success (`200 OK`):** Event object including nested `organizer` (`id`, `name`, `email`).
- **Errors:** `400` invalid id, `404` event not found.

#### 6. Update Event
- **Endpoint:** `PATCH /api/v1/events/:id`
- **Access:** Protected (`organizer` owner only)
- **Body (at least one field):** `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.
- **Behavior:** Recalculates `available_seats = new_total_seats - confirmed_sold` when `total_seats` changes; rejects with `400` if below sold tickets.
- **Success (`200 OK`):** Updated event record.
- **Errors:** `400`, `401`, `403`, `404`.

#### 7. Delete Event
- **Endpoint:** `DELETE /api/v1/events/:id`
- **Access:** Protected (`organizer` owner only)
- **Behavior:** Blocked with `400` if any `confirmed` bookings exist; otherwise deletes the event (cascading cancelled bookings).
- **Success (`200 OK`):** `{ "success": true, "message": "Event deleted successfully", "data": null }`.
- **Errors:** `400`, `401`, `403`, `404`.

### Bookings

#### 8. Book Event Tickets
- **Endpoint:** `POST /api/v1/bookings`
- **Access:** Protected (`attendee` or `organizer`)
- **Body:**
  ```json
  {
    "event_id": 1,
    "tickets_booked": 2
  }
  ```
- **Behavior:** Runs inside a SQL transaction (`BEGIN` / `FOR UPDATE` / `COMMIT` / `ROLLBACK`), blocks self-booking (`403`) and past events (`400`), checks seat availability (`400`), computes `total_price`, decrements `available_seats`, and inserts a `confirmed` booking.
- **Success (`201 Created`):** Created booking record.
- **Errors:** `400`, `401`, `403`, `404`.

#### 9. Get User Bookings
- **Endpoint:** `GET /api/v1/bookings`
- **Access:** Protected (any authenticated user)
- **Success (`200 OK`):** Bookings belonging to `req.user.id` (newest first) with nested `event` summary.
- **Errors:** `401`.

#### 10. Cancel Booking
- **Endpoint:** `PATCH /api/v1/bookings/:id/cancel`
- **Access:** Protected (booking owner only)
- **Behavior:** Transactional check for existence (`404`), ownership (`403`), already cancelled (`409`), and past event date (`400`); marks booking `cancelled` and restores `available_seats`.
- **Success (`200 OK`):** Updated booking record.
- **Errors:** `400`, `401`, `403`, `404`, `409`.
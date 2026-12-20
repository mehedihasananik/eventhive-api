# EventHive API

EventHive is a RESTful backend API for managing community events, user authentication, role-based access control, ticket bookings, and cancellations. Built with Node.js, Express 5, TypeScript, and PostgreSQL.

## Links & Submission

- **Live API:** https://eventhive-api-tan.vercel.app
- **API Base URL:** https://eventhive-api-tan.vercel.app/api/v1
- **Health Check:** https://eventhive-api-tan.vercel.app/
- **Interview Video:** [Part 1](https://drive.google.com/file/d/1xiAz9Qwy4U8aqsfmtS6zWExt3W1pek54/view) | [Part 2](https://drive.google.com/file/d/13nqhNT2Q1p1V5LoZpqWEAW65LR_LA7X6/view)

## Tech Stack

- **Runtime:** Node.js
- **Language:** TypeScript (Strict Mode)
- **Framework:** Express 5
- **Database:** PostgreSQL (Neon)
- **Validation:** Zod
- **Authentication:** JWT & bcryptjs
- **Security:** CORS, Cookie Parser, Centralized Error Handling
- **Deployment:** Vercel

## Features

- User registration and login with JWT authentication.
- Role-based access control (Attendee & Organizer).
- Organizer-only event creation and management.
- Public event listing and search.
- Event ownership verification.
- Seat-tracked ticket booking.
- Transactional booking and cancellation.
- Automatic seat restoration after cancellation.
- Input validation and centralized error handling.

## Project Structure

```text
src/
├── config/
├── db/
├── middleware/
├── types/
├── utils/
└── modules/
    ├── auth/
    ├── events/
    └── bookings/
├── app.ts
└── server.ts
```

## Installation & Setup

**1. Clone the repository**

```bash
git clone https://github.com/mehedihasananik/eventhive-api.git
cd eventhive-api
```

**2. Install dependencies**

```bash
npm install
```

**3. Configure environment variables**

Create a `.env` file using `.env.example`.

```env
DATABASE_URL=your_database_url
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
PORT=5000
FRONTEND_URL=http://localhost:3000
```

**4. Run the project**

```bash
npx tsc --noEmit
npm run dev
```

**5. Build for production**

```bash
npm run build
node ./dist/server.js
```

## API Endpoints

Base URL: `/api/v1`

| Method | Endpoint               | Access            | Description       |
| ------ | ---------------------- | ----------------- | ----------------- |
| GET    | `/`                    | Public            | Health check      |
| POST   | `/auth/signup`         | Public            | Register user     |
| POST   | `/auth/login`          | Public            | User login        |
| POST   | `/events`              | Organizer         | Create event      |
| GET    | `/events`              | Public            | Get all events    |
| GET    | `/events/:id`          | Public            | Get event details |
| PATCH  | `/events/:id`          | Organizer (Owner) | Update event      |
| DELETE | `/events/:id`          | Organizer (Owner) | Delete event      |
| POST   | `/bookings`            | Authenticated     | Book tickets      |
| GET    | `/bookings`            | Authenticated     | Get user bookings |
| PATCH  | `/bookings/:id/cancel` | Booking Owner     | Cancel booking    |

## Authentication & Authorization

- JWT-based authentication using Bearer tokens.
- Default role: `attendee`.
- Available roles: `attendee` and `organizer`.
- Organizers can manage only their own events.
- Users can access and cancel only their own bookings.
- Unauthorized requests return `401`, while insufficient permissions return `403`.

## Booking & Transaction Management

Bookings use PostgreSQL transactions to ensure data consistency.

- Checks event availability before booking.
- Prevents users from booking their own events.
- Prevents booking past events.
- Automatically updates available seats.
- Restores seats when bookings are cancelled.
- Uses row-level locking to prevent overbooking.

## Response Format

**Success Response**

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

**Error Response**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": []
}
```

## Repository

[GitHub – EventHive API](https://github.com/mehedihasananik/eventhive-api)

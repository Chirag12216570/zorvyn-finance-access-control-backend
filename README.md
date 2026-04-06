# Finance Data Processing and Access Control Backend

A complete backend implementation for the Zorvyn assignment, focused on clean architecture, robust API behavior, and role-based access control.

## Tech Stack

- Node.js + TypeScript
- Express 5
- Prisma ORM
- SQLite (SQL persistence, easy local setup)
- JWT Authentication
- Zod validation
- Swagger UI docs
- Vitest + Supertest integration tests
- Rate limiting + secure middleware (Helmet/CORS)

## Features Implemented

### Core requirements

- User and role management
  - Create users
  - List users with filters and pagination
  - Update role/status/password/name
  - Roles: `VIEWER`, `ANALYST`, `ADMIN`
  - Status: `ACTIVE`, `INACTIVE`
- Financial record management
  - Create, list, update, delete records
  - Fields: amount, type, category, date, notes
  - Filtering by type/category/date/search
- Dashboard summary APIs
  - Total income
  - Total expenses
  - Net balance
  - Category-wise totals
  - Recent activity
  - Monthly or weekly trends
- Access control
  - `VIEWER`: read records + dashboard summary
  - `ANALYST`: read records + dashboard summary
  - `ADMIN`: full CRUD + user management
- Validation and error handling
  - Strong request validation with Zod
  - Centralized error handler
  - Proper status codes and messages
- Data persistence
  - SQL persistence with SQLite via Prisma

### Optional enhancements implemented

- JWT authentication (`/api/auth/login`, `/api/auth/me`)
- Pagination on list endpoints
- Search support on users/records
- Soft delete for records (`DELETE /api/records/:id`)
- Optional hard delete (`?hardDelete=true`)
- Rate limiting across API
- API docs (`/docs`)
- Integration tests
- Seed script for default admin

## Project Structure

```text
src/
  app.ts
  server.ts
  config/
  docs/
  lib/
  middlewares/
  routes/
  services/
  types/
  utils/
  validators/
prisma/
  schema.prisma
  seed.ts
tests/
  api.test.ts
```

## Setup and Run

1. Install dependencies:

```bash
npm install
```

2. Configure env:

```bash
copy .env.example .env
```

Set a strong `JWT_SECRET` in `.env`.

Minimum `.env` values:

```env
DATABASE_URL="file:./dev.db"
PORT=4000
NODE_ENV=development
JWT_SECRET="replace-with-a-long-random-secret-at-least-32-characters"
JWT_EXPIRES_IN="1d"
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=120
```

3. Run migrations:

```bash
npm run prisma:migrate
```

4. Seed default admin:

```bash
npm run prisma:seed
```

5. Start in dev mode:

```bash
npm run dev
```

Server runs on `http://localhost:4000`.

## API Docs

Swagger UI is available at:

- `http://localhost:4000/docs`

## Default Seeded Admin

- Email: `admin@zorvyn.local`
- Password: `Admin@12345`

If you run tests, the test setup recreates users for isolation. Run `npm run prisma:seed` again to restore the default seeded admin credentials above.

## Key Endpoints

- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/health`
- `GET /api/users` (Admin)
- `POST /api/users` (Admin)
- `PATCH /api/users/:id` (Admin)
- `GET /api/records` (Viewer/Analyst/Admin)
- `POST /api/records` (Admin)
- `PATCH /api/records/:id` (Admin)
- `DELETE /api/records/:id` (Admin)
- `GET /api/dashboard/summary` (Viewer/Analyst/Admin)

## Running Tests

```bash
npm run test
```

## Assumptions and Tradeoffs

- SQLite is chosen for quick setup and reviewer convenience. Prisma schema can be switched to PostgreSQL/MySQL without redesigning APIs.
- Soft delete is used for safer data handling; hard delete is still available when needed.
- `VIEWER` and `ANALYST` are both read-only based on assignment examples.
- API docs are manually curated in OpenAPI object for clarity and no magic generation.

## Submission Readiness

This implementation prioritizes:

- Maintainable service-oriented code
- Strict request validation
- Explicit access rules
- Business-focused dashboard aggregations
- Clear setup and reproducible testing

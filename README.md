# E-Commerce User Registration API

Backend API for user registration (`POST /users`) with real PostgreSQL integration tests and GitHub Actions CI.

## Project Structure

- `src/db.js` — PostgreSQL connection pool and `users` table initialization
- `src/app.js` — Express application implementing `POST /users`
- `src/server.js` — Server entry point
- `tests/users.integration.test.js` — Real PostgreSQL integration tests (no mocking) with automatic test data cleanup
- `.github/workflows/test.yml` — GitHub Actions CI workflow with a PostgreSQL 16 service container

## Running Locally

1. Ensure PostgreSQL is running and create the test database (default: `ecommerce_test`).
2. Copy `.env.example` to `.env` and update credentials if needed.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Run integration tests:
   ```bash
   npm test
   ```

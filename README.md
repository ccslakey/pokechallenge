# Pokédex 151

React + TypeScript Pokédex for the original 151 Pokémon with a team builder, saved teams, and type coverage UI. The frontend runs on Vite, the API runs on Express, and saved teams are stored in Postgres.

## Prerequisites

- Node.js 20+
- npm
- Postgres running locally

## Project Setup

1. Install dependencies:

```bash
npm install
```

2. Create a local Postgres database if you do not already have one:

```bash
createdb pokechallenge
```

3. Create a `.env` file in the repo root:

```env
DATABASE_URL=postgres://<your-postgres-user>@localhost:5432/pokechallenge
PORT=3001
```

If your Postgres setup uses a password or a different host/port, update the connection string accordingly.

## Run Locally

1. Apply the database schema:

```bash
npm run db:migrate
```

2. Start the API in one terminal:

```bash
npm run dev:server
```

3. Start the frontend in a second terminal:

```bash
npm run dev
```

4. Open the Vite URL shown in the terminal, usually:

```text
http://localhost:5173
```

The Vite dev server proxies `/api` requests to `http://localhost:3001`.

## Useful Scripts

- `npm run dev` starts the frontend only.
- `npm run dev:server` starts the Express API in watch mode.
- `npm run server` starts the Express API once.
- `npm run db:migrate` applies `server/db/schema.sql` to the database in `.env`.
- `npm run test` runs the API tests plus the client coverage/UI tests.
- `npm run build` builds both the frontend and the server.

## Notes

- The server and migration scripts automatically load environment variables from `.env`.
- Pokédex data still comes directly from PokéAPI in the browser.
- Saved teams are stored in Postgres; type coverage is computed client-side and is not persisted.

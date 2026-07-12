# Integrate PostgreSQL Database (Supabase)

This plan outlines the integration of a PostgreSQL database to store research sessions and reports permanently, preventing data loss when the server restarts. We will use **Supabase** (a highly recommended free Postgres provider) and **Prisma** (a modern Node.js ORM).

## User Review Required
> [!IMPORTANT]
> **Action Required**: Because I cannot create a Supabase account on your behalf (it requires your email/Google login), you will need to create the database yourself, and I will write all the code to connect to it.

Please follow these 3 quick steps before approving this plan:
1. Go to [Supabase.com](https://supabase.com/) and sign in.
2. Create a new Project (it's free).
3. Once created, go to **Project Settings -> Database** and copy the **Connection String (URI)**. It should look like this: `postgresql://postgres.[project-id]:[password]@aws-0-REGION.pooler.supabase.com:6543/postgres`.

## Open Questions
> [!WARNING]
> Please paste your Supabase Connection String in the chat so I can add it to your `.env` file and initialize the database. (If you prefer not to share it, I can add a placeholder to `.env` and you can paste it yourself later). 

## Proposed Changes

### Database Setup (Prisma)
- Install Prisma CLI and Prisma Client (`npm install prisma @prisma/client`).
- Initialize Prisma schema in the `server` directory.
- Define a `ResearchSession` table to store:
  - `id` (UUID)
  - `companyName` (String)
  - `status` (String: pending, completed, error)
  - `result` (JSON: Stores the final AI report)
  - `createdAt` (DateTime)

### Server Implementation

#### [MODIFY] server/src/routes/research.js
- Keep the in-memory Map for real-time SSE streaming (since SSE requires active live connections).
- **On `POST /api/research`**: Create a new row in the Postgres database with status `pending`.
- **On Research Completion**: When the AI agent completes its task, update the Postgres database row with status `completed` and save the massive `result` JSON payload permanently.

#### [NEW] server/src/db/prisma.js
- Create a singleton instance of the Prisma Client to be shared across the backend to prevent connection pool exhaustion.

## Verification Plan

### Manual Verification
- Start the server.
- Perform a new research search on the frontend.
- Restart the server manually (`Ctrl+C` and `npm start`).
- Verify that the data is not lost and is successfully stored in your Supabase database dashboard.

# OwO Farming Manager

A full‑stack automation system for managing multiple Discord accounts that farm the **OwO Bot**.

## Stack
- **Node.js** + **TypeScript**
- **discord.js** (v14+)
- **PostgreSQL** + **Prisma**
- **React** (Vite)
- **Express**
- **Redis** / **BullMQ** for job scheduling

The repository is a monorepo with the following packages:
- `apps/discord-control-bot` – Discord slash‑command bot that admins use.
- `apps/api` – Express API exposing token, account, and farm endpoints.
- `apps/dashboard` – React dashboard UI.
- `packages/database` – Prisma schema and client.
- `packages/scheduler` – BullMQ job scheduler.
- `packages/farming-engine` – Core command executor.
- `packages/logger` – Secure logger that redacts tokens.
- `packages/shared` – Types and utilities (encryption, validation, etc.).

## Getting Started
1. Copy `.env.example` to `.env` and fill in your secrets.
2. Run `docker-compose up -d` to start PostgreSQL and Redis.
3. Install dependencies: `npm install` (workspace will install all).
4. Generate Prisma client: `npm run generate --workspace=@owo-farming/database`.
5. Apply migrations: `npm run migrate --workspace=@owo-farming/database`.
6. Start services:
   - `npm run dev --workspace=apps/api`
   - `npm run dev --workspace=apps/discord-control-bot`
   - `npm run dev --workspace=apps/dashboard`

Further implementation (token rotation, OwO Bot auto‑accept, scheduler logic, UI components) will be added incrementally.

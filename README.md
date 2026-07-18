# Employee Management System (EMS)

Full monorepo restored: **Express + PostgreSQL API**, **Next.js frontend**, **JWT + bcrypt**, **Docker Compose**.

## Run with Docker

```bash
docker compose up --build -d
```

| Service | URL |
|---------|-----|
| Web | http://localhost:3000 |
| API | http://localhost:4000/api/health |
| Postgres | localhost:5433 |

### Demo logins (password: `password123`)

| Email | Role |
|-------|------|
| `admin@ems.local` | Super Admin |
| `hr@ems.local` | HR Manager |
| `employee@ems.local` | Employee |

## Git

Build output is ignored (`dist/`, `.next/`, `node_modules/`). Only source should be committed.

```bash
git add .
git status   # should not list dist or node_modules
```

## Local dev

```bash
docker compose up -d db
cd backend && cp .env.example .env && npm install && npx prisma migrate deploy && npm run db:seed && npm run dev
cd frontend && cp .env.example .env.local && npm install && npm run dev
```

## Tests

```bash
cd backend && npm test
```

## API documentation

| Format | Path |
|--------|------|
| Human-readable | [`docs/API.md`](./docs/API.md) |
| OpenAPI 3.0 | [`docs/openapi.yaml`](./docs/openapi.yaml) |

Base URL: `http://localhost:4000` · All routes under `/api`.

Preview OpenAPI (optional):

```bash
npx @redocly/cli preview-docs docs/openapi.yaml
```

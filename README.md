# Solar Capstone — Backend

A **modular monolith** with a background email worker, built for user authentication.

- **`main-app/`** — the core Express app. Owns the `users` data and exposes auth endpoints: register, login, forgot-password, reset-password. Enqueues background email jobs.
- **`main-app/services/email/`** — the email service. Renders templates, sends via [Resend](https://resend.com), and records every send in the `email_logs` table (model: `src/shared/models/emailLog.model.js`) for idempotency.
- **Email worker** — a second process started from the same `main-app` code (`npm run worker`). It consumes the BullMQ `email` queue and calls the email service directly. No HTTP call in between.

```
┌──────────────┐  enqueue job   ┌─────────┐   consume    ┌──────────────────────┐
│   main-app   │ ─────────────▶ │  Redis  │ ───────────▶ │     email worker     │ ──▶ Resend
│  (web API)   │   (BullMQ)     │  queue  │              │ services/email       │
└──────────────┘                └─────────┘              │ (writes email_logs)  │
                                                         └──────────────────────┘
```

## Stack

| Area        | Choice                                                   |
| ----------- | -------------------------------------------------------- |
| Runtime     | Node.js 20+ (CommonJS)                                   |
| Framework   | Express 5                                                |
| Database    | **PostgreSQL** via **Sequelize** ORM (model validation)  |
| Validation  | Joi (requests) + Sequelize (model/DB layer)              |
| Auth        | JWT (`jsonwebtoken`) + `bcryptjs`                        |
| Background  | BullMQ + Redis (`ioredis`)                               |
| Email       | Resend                                                   |
| File storage| Filebase (S3-compatible) via AWS SDK v3 + `multer`       |
| API docs    | Swagger / OpenAPI 3 (`/api-docs`)                        |
| Tests       | Jest + Supertest                                         |

## Roles

Three roles, one `users` table:

- **`admin`** — seeded (`npm run db:seed`), never self-registered.
- **`customer`** and **`installer`** — share one register/login screen with a toggle that sets `role`.

Email is **globally unique** (one account per email). Login enforces the toggle: wrong password → `401`; correct password but wrong role → `403` telling the user which login to use.

## Auth endpoints (`main-app`, prefix `/api/v1`)

| Method | Path                     | Purpose                                  |
| ------ | ------------------------ | ---------------------------------------- |
| POST   | `/users/register`        | Create a customer/installer account, queue a welcome email |
| POST   | `/users/login`           | Return a JWT (`role` must match account) |
| POST   | `/users/forgot-password` | Email a single-use reset link (15 min)   |
| POST   | `/users/reset-password`  | Set a new password with the token        |

**Register body:** `fullName`, `email`, `phone` (Nigerian format), `location` (one field, `"State / LGA"` e.g. `"Lagos / Ikeja"` — split into `state` + `lga` server-side), `password` (min 8), `confirmPassword`, `role` (`customer`\|`installer`).

**Login body:** `email`, `password`, `role` (`customer`\|`installer`).

## Installer verification (`main-app`, prefix `/api/v1`)

Installers submit a **business profile** plus **verification documents** (PDF only, max 5 MB each) for manual admin review before earning a verified badge. Files are stored in Filebase; the DB keeps only the object key, and a short-lived **presigned URL** is minted on read. Allowed statuses/document types live in app-layer constants ([`installerVerification.js`](main-app/src/shared/constants/installerVerification.js)) — the columns are plain strings, not Postgres enums.

Status lifecycle: `pending → inReview → verified | rejected` (a rejected installer can fix documents and resubmit). On a decision the installer is **emailed** the outcome (approved, or rejected with the reason), and every decision is recorded in an **append-only review-history** table. The `installer_profiles` row keeps only the latest verdict (for fast, join-free reads); the admin detail endpoint returns the full history.

| Method | Path                                | Role      | Purpose                                    |
| ------ | ----------------------------------- | --------- | ------------------------------------------ |
| POST   | `/installers/profile`               | installer | Create or update the business profile      |
| GET    | `/installers/profile`               | installer | Own profile + documents (presigned URLs)   |
| POST   | `/installers/documents`             | installer | Upload PDFs (one field per document type)  |
| DELETE | `/installers/documents/:documentId` | installer | Remove a document                          |
| POST   | `/installers/submit`                | installer | Submit for review (needs required docs)    |
| GET    | `/admin/installers?status=inReview` | admin     | Review queue (filter by status)            |
| GET    | `/admin/installers/:id`             | admin     | Submission + applicant + docs + history    |
| PATCH  | `/admin/installers/:id/review`      | admin     | Approve or reject (with `rejectionReason`) |

**Required documents to submit:** government ID, proof of address, training certificate, evidence of previous projects — plus a CAC certificate when `isRegisteredBusiness` is `true`. Optional: TIN, professional membership, manufacturer authorisation, customer reference.

> **Prerequisites:** Node.js 20+, a PostgreSQL database, and a running Redis
> (e.g. `docker run -p 6379:6379 redis`).

### 1. Install dependencies

Everything lives in `main-app`, so run all commands from there:

```bash
cd main-app
npm install
```

### 2. Configure env

Copy `main-app/.env.example` to `main-app/.env` and fill in the blanks:

- `DATABASE_URL` (Postgres), `JWT_SECRET`, `REDIS_URL`, `CLIENT_URL`
- `RESEND_API_KEY` and `EMAIL_FROM` for sending email
- `FILEBASE_ACCESS_TOKEN` / `FILEBASE_SECRET_KEY` / `FILEBASE_BUCKET` for installer document uploads

> The web app and the email worker read the **same** `.env`, so they share one database and one Redis.
>
> Set `DATABASE_SSL=true` for hosted Postgres that requires SSL (Neon, Supabase, Render, Railway).
>
> Paste your **own** `RESEND_API_KEY` — no live key is committed to this repo.

### 3. Run migrations

Creates all the tables, including `email_logs`. Set `DATABASE_URL` in `main-app/.env` first:

```bash
npm run db:migrate
```

**Inspect / roll back:**

```bash
npm run db:migrate:status      # show which migrations have run
npm run db:migrate:undo        # roll back the most recent migration
npm run db:migrate:undo:all    # roll back every migration
```

Then seed the admin account (reads `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_FULLNAME` from `main-app/.env`):

```bash
npm run db:seed
```

### 4. Run the app and the email worker

```bash
npm run dev:all     # starts the web API and the email worker together
```

Or separately: `npm run dev` for the API and `npm run worker:dev` for the email worker.

### 5. Verify

```bash
npm test        # runs the test suite
```

Swagger UI: `http://localhost:3000/api-docs`.

## Tests

From `main-app/`:

```bash
npm test
```

## Contributing

Commit messages follow **Conventional Commits** — see [docs/COMMIT_CONVENTION.md](docs/COMMIT_CONVENTION.md)
(e.g. `feat: add admin seeding`, `fix(auth): enforce login role toggle`).
Branch off `development` and open pull requests into it, not `main`.

## Notes

- The email service has no HTTP endpoints of its own. Emails are sent only by the worker, from jobs the web app puts on the queue.
- On Render's free tier the worker runs **inside** the `solar-main-app` web service via `npm run start:all` (it starts the API and the worker together) — Render has no free standalone worker. On the free plan the instance sleeps when idle, so queued emails are sent when the next request wakes it. For always-on delivery, split the worker back into its own paid `worker` service.
- Redis and Postgres are **external** on Render (passed in as `REDIS_URL` / `DATABASE_URL`, `sync: false`), because the free tier won't host a second free datastore alongside an existing free Postgres. Any free managed Redis works — Redis Cloud's 30 MB free tier is the best fit for BullMQ (not command-metered); Upstash also works. Use the provider's `rediss://` (TLS) URL.
- Swagger UI: `http://localhost:3000/api-docs`.

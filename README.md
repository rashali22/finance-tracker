# Personal Finance Tracker

A full stack app for recording income and expenses in four currencies, with a dashboard and role based access.

## Live demo

| | Link |
|---|---|
| App | https://finance-tracker-drab-nu.vercel.app |
| API health check | https://finance-tracker-klf1.onrender.com/api/health |
| API documentation | https://finance-tracker-klf1.onrender.com/api/docs |

The backend runs on a free Render server that sleeps when idle, so the first request can take about a minute. Demo logins are listed under [Demo accounts](#demo-accounts).


## Features

- Register and log in
- Add, view, edit and delete transactions
- Search, filter, sort and pagination (up to 500 rows a page), with virtual scrolling
- Currencies: INR (default), USD, EUR and GBP. Each transaction has one currency. There is no conversion, and different currencies are never added together.
- Dashboard with monthly and yearly views: category pie chart, trend line chart, income vs expenses bar chart, totals and averages
- Admin page to change roles and delete users
- Light and dark theme
- API documentation with Swagger

## Stack

| Part | Used |
|---|---|
| Frontend | React 18 (Vite), React Router, Recharts, react-window |
| Backend | Node.js, Express |
| Database | PostgreSQL on Neon, with the `pg` library (no ORM) |
| Cache | Redis on Upstash, with `ioredis` |

Plain JavaScript. No Docker.

## Setup

You need Node.js 22, a Neon database and an Upstash Redis database.

**Backend** (http://localhost:4000):

```bash
cd backend
npm install
cp .env.example .env   # then fill it in
npm run migrate        # creates the tables and categories
npm run seed           # creates demo accounts and sample data
npm run dev
```

**Frontend** (http://localhost:5173), in a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Both `migrate` and `seed` are safe to run more than once. `seed` resets the demo passwords and roles, and adds sample data only if it is not there yet.

## Deployment

| Part | Host | Settings |
|---|---|---|
| Backend | Render web service | Root `backend`, build `npm install`, start `npm start`. Set the backend variables below, with `CORS_ORIGIN` as the Vercel address |
| Frontend | Vercel | Root `frontend`, preset Vite. Set `VITE_API_URL` to the Render address |

Do not put `/` at the end of either address.

## Environment variables

`backend/.env`:

| Variable | Meaning | Example |
|---|---|---|
| `PORT` | Port of the API | `4000` |
| `DATABASE_URL` | Neon connection string | `postgresql://user:password@host/dbname?sslmode=require` |
| `REDIS_URL` | Upstash Redis URL, starting `rediss://` (not the REST URL) | `rediss://default:password@host:6379` |
| `JWT_SECRET` | Long random text that signs tokens. Required. | |
| `JWT_EXPIRES_IN` | How long a login lasts | `1h` |
| `CORS_ORIGIN` | Address of the frontend | `http://localhost:5173` |

`frontend/.env`:

| Variable | Meaning | Example |
|---|---|---|
| `VITE_API_URL` | Address of the API | `http://localhost:4000` |

Never commit a `.env` file.

## Demo accounts

Created by `npm run seed`.

| Email | Password | Role | Sample data |
|---|---|---|---|
| `admin@demo.com` | `Admin@123` | admin | none (sees everyone's) |
| `user@demo.com` | `User@1234` | user | about 330 transactions |
| `readonly@demo.com` | `Read@1234` | read-only | about 330 transactions |

The sample data covers the last 24 months, mostly in INR.

## API documentation

Live: https://finance-tracker-klf1.onrender.com/api/docs

Local, with the backend running: http://localhost:4000/api/docs

Log in with `POST /api/auth/login`, press **Authorize** and paste the token.

## Roles

| Action | admin | user | read-only |
|---|---|---|---|
| View transactions and dashboard | everyone's | own | own |
| Add, edit and delete transactions | everyone's (new ones are their own) | own | no |
| View categories | yes | yes | yes |
| List users, change roles, delete users | yes, except themselves | no | no |

New accounts always get the role `user`. The API enforces the roles; the frontend only hides or disables what a role cannot do.

## Security

- Passwords are hashed with bcrypt.
- Login tokens are JWTs signed with HS256, holding only the user id and role.
- All SQL uses parameters, so input is never run as SQL.
- HTML is stripped from text input, and React escapes what it shows.
- `helmet` sets security headers, request bodies are limited to 10 KB, and CORS allows only `CORS_ORIGIN`.

Things to know before real use:

- The frontend keeps the token in `localStorage`. A script injected into the page could read it.
- A role change or deleted account takes full effect only at the next login, or when the token expires.
- The demo passwords are public. Remove the demo accounts, or change their passwords, before storing real data.
- Rate limit counts are kept in memory and reset when the server restarts. Behind a proxy such as Render, Express needs `trust proxy` set so that limits apply per visitor.
- The API documentation page is public.

## Rate limits

| Endpoints | Limit | Counted per |
|---|---|---|
| Register, login | 5 per 15 minutes each | IP address |
| Users (admin) | 100 per hour | IP address |
| Categories | 100 per hour | user |
| Transactions | 100 per hour | user |
| Analytics | 50 per hour | user |

Over the limit, the API replies `429`.

## Caching

| Data | Kept for | Cleared when |
|---|---|---|
| Analytics, one copy per user and one for all admins | 15 minutes | that user's transactions are added, edited or deleted, the user is deleted, or the seed runs |
| Category list | 1 hour | `migrate` or `seed` runs |

Replies carry an `X-Cache: HIT` or `MISS` header. If Redis is down, the app reads from the database. A change made while Redis is unreachable can leave an older copy there until it expires.

## Performance results

`npm run perf` in `backend` times `GET /api/analytics` for `user@demo.com`, 20 times without the cache and 20 times with it. It starts its own copy of the API and stays within the rate limit.

Measured on a Windows laptop, using Neon and Upstash:

| | Requests | Average | Fastest | Slowest |
|---|---|---|---|---|
| Without cache | 20 | 571.9 ms | 292.6 ms | 2314.5 ms |
| With cache | 20 | 108.3 ms | 106.6 ms | 111.0 ms |

Cached replies were about 5 times as fast on average. Times depend mostly on the distance to the database and Redis.

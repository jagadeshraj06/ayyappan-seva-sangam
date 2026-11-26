# Sri Sabari Giri Vasan Ayyappan Seva Sangam — Contribution CRM

Private web app to record, search, filter, and export money and goods contributions for Sri Sabari Giri Vasan Ayyappan Seva Sangam.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- Supabase PostgreSQL (database only — no Supabase Auth)
- Server Actions / Route Handlers for all data access
- Private access password (httpOnly cookie) — no public signup

## Setup

### 1. Install

```bash
npm install
```

### 2. Create a Supabase project

1. Create a project at [supabase.com](https://supabase.com)
2. Open **SQL Editor** and run the full script in `supabase/migrations/001_initial_schema.sql`
3. Copy **Project URL** and **service_role** key from Project Settings → API

### 3. Environment variables

```bash
cp .env.example .env.local
```

Fill in:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key (never expose to the browser) |
| `APP_ACCESS_PASSWORD` | Password to unlock the app |
| `APP_ACCESS_SECRET` | HMAC secret for the access cookie (optional but recommended) |

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You will be asked for the access password.

## Features

- Dashboard with live totals and recent contributions
- Add money or multi-item goods contributions
- Contributor search before create (avoids duplicate profiles)
- Search & filters (name, phone, type, month, year, date range)
- Contributor history page
- Reports: money, contributor-wise, date-wise, goods, monthly
- Export CSV / Excel (all, filtered, date-wise, name-wise, money, goods)
- Delete confirmation; server-side validation; RLS enabled with no public policies

## Security notes

- There is **no** public registration or login UI beyond the private password gate
- All database calls use the service role key **on the server only**
- Row Level Security is enabled with **no anon policies** — direct client access is blocked
- Change `APP_ACCESS_PASSWORD` before any real use

## Backups

In Supabase Dashboard → **Database** → **Backups**, enable Point-in-Time Recovery (Pro) or schedule regular logical dumps. Also export CSV/Excel periodically from **Reports / Export** as an offline copy.

## Scripts

```bash
npm run dev      # development
npm run build    # production build
npm run start    # run production build
npm run lint     # eslint
```

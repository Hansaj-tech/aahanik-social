# Aahanik — daily sadhana & Gun

An **Aahanik tracker** for BAPS devotees, with a social side. The home screen is the daily Aahanik: tick off each practice and keep your streak. Each person also has a profile and an @username, and can share **Gun**: a positive prasang or good quality they noticed in a friend. A moderator approves each Gun, or sends it back to be changed, before it is shown. Approved Guns appear in a feed sorted like Reddit (Hot / New / Top today, this week, this month, all time) and on the friend's profile, where others can **praise** them.

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, `proxy.ts`), React 19 |
| Auth | Clerk (Google sign-in), via Vercel Marketplace |
| Database | Neon Postgres (encrypted at rest, TLS), via Vercel Marketplace |
| DB access | Drizzle ORM, **server-side only** |
| Validation | zod |
| Abuse protection | Vercel BotID on Gun/praise actions, per-user daily Gun limit |

## Security model

- **The browser never talks to the database.** All reads and writes go through the Data Access Layer in `lib/dal/*` (`server-only`). Each entry point resolves the Clerk session itself (`lib/dal/session.ts`) and checks ownership and role with the pure rules in `lib/policy.ts`.
- `proxy.ts` only redirects signed-out visitors and sets the CSP. It is **not** the security boundary.
- **Server actions** (`app/actions/*`) re-authenticate, validate every input with zod, and return only safe error messages (`lib/dal/result.ts`).
- **Points, streak and praise counts are computed on the server** inside row-locked transactions. A client can't award itself Rajipo or double-praise.
- **Least-privilege DB role:** the app connects as `aahanik_app` (`APP_DATABASE_URL`), which can read and write rows but can't change the schema. Migrations use the owner role (`DATABASE_URL_UNPOOLED`). Setup: `scripts/create-app-role.mjs`.
- **Privacy:** profiles show name, @username, Kshetra, bio and streak. Rajipo appears only on your own screens and on your Kshetra's leaderboard; daily task history stays private.
- **Headers:** strict nonce-based CSP (via Clerk), HSTS, `X-Frame-Options: DENY`, `nosniff`, and a Referrer-Policy.

## The tracker

- **Main Aahanik:** 10 tasks (2 Aarti, 3 Mansi, Vachnamrut, Swamini Vato, Nitya Prerna, Chesta, Pooja). Doing all of them makes a Super day.
- **Bonus Rajipo:** extra Aarti (Mangla, Rajbhog, Shayan), 4th and 5th Mansi, Bhajan, Dhyan, Seva, Satsang Sabha, Niyam, and any task an admin adds (daily, or one-time with dates).
- **Ticking is instant:** each tick adds that task's Rajipo, and unticking removes it. Before 6 AM local time you are still filling in yesterday. The server works out the day from the user's saved timezone, so the browser never chooses the date.
- **Streaks** count days in a row with anything recorded: any tick, or "No Aahanik". They are worked out from the days themselves on every tick, so they can't drift. Each task also shows its own streak.
- **Admins** edit tasks (name, points, group, order, link, one-time window) and home-screen content (This Week's Vanchan and links, quote and motivations, guru image, badge milestones) in /admin.
- **Leaderboard:** Rajipo within your Kshetra, this month or all time. Kshetra admins and super admins can switch Kshetra.

## Roles

| Role | Can |
|---|---|
| member | track Aahanik, write and praise Guns, hide Guns about themselves |
| moderator | approve Guns about people in their Kshetras, or send them back, and remove comments |
| kshetra_admin | the same, plus see those Kshetras' members, daily logs and reports |
| admin (shown as Super admin) | everything in every Kshetra, plus announcements, roles and Chaturmas content |

Set roles in **/admin**. To make the first admin, put their Google email in `BOOTSTRAP_ADMIN_EMAILS` (comma-separated) before they finish onboarding, or import the old Firebase data (admins carry over).

## Development

```bash
pnpm install
vercel link && vercel env pull --yes   # Clerk + Neon credentials into .env.local
pnpm db:migrate                        # apply drizzle/ migrations
pnpm dev
```

| Command | Purpose |
|---|---|
| `pnpm db:generate` | create a migration after editing `db/schema.ts` |
| `pnpm db:migrate` | apply migrations (owner role) |
| `pnpm test` | unit tests + DAL integration tests against Neon (as the app role; test rows are cleaned up) |
| `pnpm typecheck` | TypeScript |

## Migrating from the live Firebase app (`master` branch)

```bash
FIREBASE_SERVICE_ACCOUNT=/path/to/key.json pnpm tsx scripts/migrate-firestore.ts          # dry-run summary
FIREBASE_SERVICE_ACCOUNT=/path/to/key.json pnpm tsx scripts/migrate-firestore.ts --apply
```

Old accounts are staged in `legacy_users`. When someone signs in with the same verified Google email and finishes onboarding, their Rajipo, streak, role and daily logs carry over once.

## Project layout

```
app/
  (app)/            signed-in pages: / (Aahanik tracker, home), feed, gun/new, gun/[id], u/[username], me, admin, chaturmas
  actions/          server actions (auth + zod + DAL)
  onboarding/       pick username + Kshetra
  sign-in/          Clerk sign-in
db/schema.ts        Drizzle schema
drizzle/            SQL migrations
lib/dal/            Data Access Layer (server-only)
lib/policy.ts       pure authorization + scoring rules
proxy.ts            sign-in redirect + CSP
tests/              Vitest unit + integration tests
```

## Roadmap

- **"Help me write" with AI:** draft a Gun from a rough description using an open Qwen model through the AI SDK. The `guns.ai_assisted` column is already there.
- **Reports for admins:** weekly Kshetra summaries by email (Resend + Vercel Schedules), and WhatsApp/SMS later, with phone numbers encrypted at the column level.

# Aahanik — daily sadhana & Gun

An **Aahanik tracker** for BAPS devotees, with a social side. The home screen is the daily Aahanik: tick off each practice and keep your streak. Each person also has a profile and an @username, and can share **Gun**: a positive prasang or good quality they noticed in a friend. A Kshetra admin approves each Gun before it is shown. Approved Guns appear in a feed sorted like Reddit (Hot / New / Top today, this week, this month, all time) and on the friend's profile, where others can **praise** them.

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
- **Privacy:** profiles show name, @username, Kshetra, bio and streak. Rajipo and daily logs are visible only to the owner; Kshetra admins can also read logs for their Kshetra.
- **Headers:** strict nonce-based CSP (via Clerk), HSTS, `X-Frame-Options: DENY`, `nosniff`, and a Referrer-Policy.

## Roles

| Role | Can |
|---|---|
| member | track Aahanik, write and praise Guns, hide Guns about themselves |
| kshetra_admin | approve or reject Guns about people in their Kshetras |
| admin | everything, plus announcements, roles and Chaturmas content |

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

## Migrating from the Firebase version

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

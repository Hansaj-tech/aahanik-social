# Aahanik Social — Security Audit & Testing Report

**Date:** 2026-12-17
**Scope:** Full codebase, branch `revamp/social` (commit `b3fdbdc`)
**Conducted by:** Claude Code, at the request of the project owner

---

## 1. Summary

A static review of the full application (server actions, data-access layer,
authentication, Firestore access rules, API routes, and client components)
was carried out, alongside the project's automated test suite. Five
correctness bugs were found and fixed during this pass (listed in §3). Three
further issues remain open and are described in §4, with no code changes
yet applied.

**What this report does *not* cover:** there was no dynamic penetration
test, no live vulnerability scanner, and no manual browser-based QA pass —
all checks below are static code review plus the existing automated test
suite. See §5 for what manual testing would still add.

---

## 2. Methodology

| Area | How it was checked |
|---|---|
| Authentication & sessions | Read `proxy.ts` and `lib/dal/session.ts` in full; traced the Firebase session-cookie lifecycle from `/api/auth/session` through every `requireUser`/`requireUserPage` call site. |
| Authorization | Read the role/Kshetra-moderation checks (`lib/policy.ts`) and spot-checked that every admin-only DAL function (`lib/dal/*.ts`) calls them before acting. |
| Input validation | Reviewed the Zod schemas backing every Server Action (`app/actions/*.ts`). |
| Data exposure | Checked what each DAL "public" read returns (profile, leaderboard, feed) against what's actually private (`lib/dal/users.ts`'s `toPublic`, `getMyStats`). |
| Firestore rules | Read `firestore.rules` directly. |
| Secrets handling | Grepped the tracked tree for API-key-shaped strings, private-key headers, and live Stripe/Firebase-style secrets; checked `.gitignore` covers `.env*.local`. |
| XSS / injection surface | Grepped for `dangerouslySetInnerHTML` and `eval(` across the codebase. |
| Automated tests | Ran `pnpm typecheck`, `pnpm build`, and `pnpm test` (Vitest). |
| Full-codebase logic review | Ran an automated multi-file code-review pass (xhigh effort) across the whole diff history of this session's changes plus the surrounding files they touch. |

---

## 3. Findings fixed during this pass

| # | Area | Finding | Fix |
|---|---|---|---|
| 1 | Session integrity | `completeOnboardingAction` wrote the new user doc and redirected to `/welcome` without calling `revalidatePath`, unlike every other mutating action in the codebase. With `staleTimes.dynamic: 180` caching rendered segments client-side for 3 minutes, a freshly onboarded user could be bounced back to a blank onboarding form instead of landing on `/welcome`. | Added `revalidatePath('/', 'layout')` before the redirect. |
| 2 | UI correctness | The guru-banner image carousel's dot indicators were absolutely positioned against a container whose height was derived through an unreliable chain of `h-full`/`max-h-full` percentages, letting them drift onto the quote text below. | Put the fixed aspect ratio on the carousel itself so every descendant sizes against a real height. |
| 3 | Data integrity | The newly added "Day streak" stat tile on the profile page read `UserDoc.streak` directly — the raw stored field, which the codebase already documents as unreliable (`lib/dal/tracker.ts` recomputes the live value from history instead, specifically so a broken streak shows as 0 immediately, rather than trusting a field that can lag). This produced a visible mismatch against the same tile on Home. | Switched to the already-correct `displayStreak()`-derived value (`profile.streak`), consistent with every other surface that shows a streak. |
| 4 | Redundant UX, not a security issue but flagged by the user | The onboarding tour (`WelcomeIntro`) and a separate "quick guide" card on Home (`FirstTimeGuide`) explained the exact same three concepts (Rajipo, streak, gold seal) back to back. | Removed `FirstTimeGuide` and its backing field/action entirely. |
| 5 | Data retention / privacy | Account deletion only *soft*-deleted: it scrubbed personal fields but kept the Firestore user document, every subcollection under it, and the Firebase Auth record indefinitely. Confirmed with the project owner that, pre-launch, there is no need to preserve this recoverable state. | `deleteAccount` now does a real hard delete: removes the user doc and all its subcollections (`recursiveDelete`), frees the username reservation, and deletes the Auth account. Verified this can't be used to delete *another* user's account — the target is always `actor.id` from the session, never a client-supplied id. Verified the existing `[deleted]` fallback in `lib/dal/guns.ts`'s `toPerson` means a deleted author/subject doesn't break ગુણ others can still see. |

All five were verified with `pnpm typecheck` and `pnpm build` passing clean after each change, and are live on `main` as of commit `b3fdbdc`.

---

## 4. Open findings (not yet fixed)

| # | Severity | Area | Finding |
|---|---|---|---|
| 1 | Important | `app/api/cron/weekly-recap/route.ts` | Per-user work (a Firestore query plus an FCM send) runs unbounded and fully concurrent via `Promise.all`, with no `maxDuration` set on the route. Past a few dozen users this risks exceeding Vercel's default function timeout, aborting the run mid-flight after some notifications have already been sent — meaning a retry would double-send to whoever already got one. |
| 2 | Important | Same file, and pre-existing in `app/api/cron/monthly-report/route.ts` | A single Firestore write batch accumulates one update per user with stale FCM tokens. Batches cap out at 500 operations; past that, `batch.commit()` throws, and because it's inside the same `Promise.all`, the whole run's bookkeeping (including the `sent` count) is discarded even though the notifications already went out. |
| 3 | Important | `hooks/use-activities.ts` | A comment justifies raising a realtime-listener document-read cap from 31 to 400 as "free until a streak passes a year" — but the read count is driven by total `activityLogs` document count, not streak length. Any user active more than ~31 days (streak or not) now has this listener read up to 400 docs per reconnect instead of 31, a cost increase reached in weeks, not a year. |
| — | Nit | `vercel.json` / weekly-recap cron | The new weekly cron does the same full `users` collection scan the monthly one does, but now 4x more often. |
| — | Nit | `app/api/cron/weekly-recap/route.ts` | A tie in week-over-week points (`thisWeek === priorWeek > 0`) falls into the "up" wording branch, so the push notification can say "up from last week" when nothing changed. |

None of these are externally exploitable — they're availability/cost/correctness risks under growth, not something an attacker can trigger from outside. No code has been changed for these yet; they're listed here for prioritization.

---

## 5. Security posture — what was confirmed sound

- **Authorization boundary is centralized.** `proxy.ts` (Next.js 16's replacement for middleware) explicitly does *not* try to authorize anything — it only checks that a session cookie is present, and documents that the real check is `lib/dal/session.ts`'s `getSession()`, which cryptographically verifies the Firebase session cookie server-side on every request. This was read and confirmed correct; a forged cookie is rejected there, not trusted anywhere upstream.
- **Firestore has a deny-all rules backstop.** `firestore.rules` denies every client-side read/write unconditionally. All real reads/writes go through the Admin SDK inside Server Actions, which bypasses rules entirely by design — rules exist only as a backstop against a misconfigured or compromised client SDK, which is the correct posture for this architecture (confirmed, not just assumed, by reading the file).
- **Cron endpoints fail closed.** All three cron routes (`monthly-report`, `reminders`, `weekly-recap`) reject the request unless `CRON_SECRET` is both set *and* matches the `Authorization: Bearer` header — there's no fallback path that lets the job run with no secret configured.
- **Session cookie is properly scoped.** `httpOnly`, `secure`, `sameSite: 'lax'`, 14-day expiry matching Firebase's own cap — set in `app/api/auth/session/route.ts`.
- **CSP is restrictive**, set per-request in `proxy.ts` with a per-request nonce, `strict-dynamic`, `object-src 'none'`, `frame-ancestors 'none'`, and an explicit allow-list for `connect-src`/`frame-src` (Firebase/Vercel analytics domains only).
- **No XSS sinks found.** No `dangerouslySetInnerHTML` and no `eval(` anywhere in the tracked source.
- **No secrets committed.** Grepped for Firebase/Google API key shapes, live Stripe-style key prefixes, and PEM private-key headers — none found in tracked files; `.env*.local` is gitignored.
- **Bot protection on content creation.** ગુણ creation (`app/actions/guns.ts`) runs Vercel's BotID (`checkBotId`) before accepting a submission.
- **The one externally reported credential this session** — a ClickUp personal API token pasted directly into chat — was never written to any file (used only inline for `curl` calls), and the user was advised to rotate it since it passed through chat text.

---

## 6. Testing performed

| Check | Result |
|---|---|
| `pnpm typecheck` | Clean, 0 errors, after every change this session. |
| `pnpm build` | Clean production build, all 24 routes compiled, after every change this session. |
| `pnpm test` (Vitest) — `policy.test.ts`, `encouragement.test.ts`, `motivation.test.ts` | **18 passed, 0 failed.** These cover the pure-logic layer: streak/rank policy rules, encouragement-line selection, and motivation-quote rotation. |
| `pnpm test` — `dal.integration.test.ts` | **Not run against real data.** This suite exercises the full Data Access Layer (guns, tracker, leaderboard, users) against the Firebase Emulator Suite, started separately via `firebase emulators:start`. The emulator wasn't available in this environment (no `firebase-tools` installed, no network access to fetch it), so these 22 test cases were skipped rather than failing on their own merits — the one reported failure was the suite's own setup code being unable to reach Google's default-credentials endpoint, not a defect in the code under test. |

**What "testing" did *not* include, and should before a real launch:**
- No live browser testing (no click-through QA of any flow — sign-up, ticking tasks, writing/approving a ગુણ, admin moderation, etc.).
- No load/concurrency testing of the cron jobs under a realistic user count (directly relevant to the two "Important" cron findings above).
- No integration-test run against the Firebase Emulator — this is the single highest-value next step, since it's the one suite that actually exercises real Firestore transactions (streak math, leaderboard ranking, moderation state machine) rather than pure functions.

---

## 7. Recommended next steps, in order

1. Run `firebase emulators:start` and `pnpm test` locally to get the integration suite executing (currently can't verify this from the environment this report was written in).
2. Fix the two "Important" cron findings (§4, items 1–2) before the weekly-recap job runs against a real, growing user list.
3. Decide on the `use-activities.ts` listener cap (§4, item 3) — 400 was a guess; the actual right number depends on expected session length and acceptable Firestore read cost.
4. A manual click-through of the core flows once the above land, ideally on a real device (PWA install, camera/file inputs, and push notifications don't fully exercise in automated tests).

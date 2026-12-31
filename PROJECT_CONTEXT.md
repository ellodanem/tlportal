# TL Portal — project context log

Local, append-only log of **git commits** and **pushes** for Track Lucia / TL Portal.

- **Automation**: enable repo hooks once (see `README.md` → “Project context log”). Hooks append a short entry on each commit and each push.
- **Agents / contributors**: follow `.cursor/rules/project-context-log.mdc`. If hooks are not installed, append the same style of entry manually after committing or pushing.

**Do not delete or rewrite past entries.** New entries go at the **bottom**.

---

### 2026-04-09 — infrastructure (manual)

- Added `PROJECT_CONTEXT.md`, `.githooks/post-commit` + `pre-push`, `.cursor/rules/project-context-log.mdc` (`alwaysApply`), and `npm run hooks:install` to point Git at `.githooks`.

---

### 2026-04-09 20:24 UTC — commit `c3c04be`

- Scaffold TL Portal: Next.js, Prisma, auth, Invoiless/1NCE API stubs, Docker optional


### 2026-04-09 20:25 UTC — pre-push (`main` → origin) @ `c3c04be`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 20:28 UTC — commit `7c179b9`

- feat(admin): customers CRUD, admin layout, Invoiless customer sync


### 2026-04-09 20:28 UTC — pre-push (`main` → origin) @ `7c179b9`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 20:29 UTC — commit `fa588e2`

- fix(edge): middleware only imports jose + next/server for Vercel


### 2026-04-09 20:29 UTC — pre-push (`main` → origin) @ `fa588e2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 20:46 UTC — commit `7a59007`

- fix(auth): POST form + HTTPS-aware session cookie for LAN/http login


### 2026-04-09 20:46 UTC — pre-push (`main` → origin) @ `7a59007`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 20:52 UTC — commit `b67390a`

- fix(login): full-page nav to /admin after success; matcher + file debug logs


### 2026-04-09 20:52 UTC — pre-push (`main` → origin) @ `b67390a`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 20:54 UTC — commit `7eb8ce2`

- fix(login): no native GET/POST to /login; allowedDevOrigins for LAN dev


### 2026-04-09 20:54 UTC — pre-push (`main` → origin) @ `7eb8ce2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 20:57 UTC — commit `b4e9be2`

- chore: gitignore debug session logs; sync PROJECT_CONTEXT


### 2026-04-09 20:57 UTC — pre-push (`main` → origin) @ `b4e9be2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 21:52 UTC — commit `9b104e4`

- Admin: dashboard, customer 360, SIMs, 1NCE import, create menu


### 2026-04-09 21:53 UTC — pre-push (`main` → origin) @ `9b104e4`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:35 UTC — commit `01237d4`

- feat(admin): devices registry, register device flow, settings branding


### 2026-04-09 22:35 UTC — pre-push (`main` → origin) @ `01237d4`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:36 UTC — commit `3792a1d`

- chore: sync PROJECT_CONTEXT after commit hook


### 2026-04-09 22:36 UTC — pre-push (`main` → origin) @ `3792a1d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:38 UTC — commit `515cdf4`

- chore: sync PROJECT_CONTEXT (hook output for 3792a1d)


### 2026-04-09 22:38 UTC — pre-push (`main` → origin) @ `515cdf4`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:38 UTC — commit `066707a`

- chore: PROJECT_CONTEXT log for 515cdf4


### 2026-04-09 22:38 UTC — pre-push (`main` → origin) @ `066707a`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:39 UTC — commit `f439b2b`

- chore: PROJECT_CONTEXT entries for 066707a


### 2026-04-09 22:39 UTC — pre-push (`main` → origin) @ `f439b2b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:39 UTC — commit `a5a6891`

- chore: PROJECT_CONTEXT for f439b2b


### 2026-04-09 22:39 UTC — pre-push (`main` → origin) @ `a5a6891`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:53 UTC — commit `811f4ec`

- feat(admin): device models, usage purpose, SIM est. MB/day, sidebar branding


### 2026-04-09 22:53 UTC — pre-push (`main` → origin) @ `811f4ec`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:53 UTC — commit `97d976b`

- chore: PROJECT_CONTEXT for 811f4ec


### 2026-04-09 22:53 UTC — pre-push (`main` → origin) @ `97d976b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:53 UTC — commit `e03fec4`

- chore: PROJECT_CONTEXT for 97d976b


### 2026-04-09 22:53 UTC — pre-push (`main` → origin) @ `e03fec4`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:53 UTC — commit `3d96641`

- chore: PROJECT_CONTEXT for e03fec4


### 2026-04-09 22:54 UTC — pre-push (`main` → origin) @ `3d96641`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:54 UTC — commit `8f29605`

- chore: PROJECT_CONTEXT for 3d96641


### 2026-04-09 22:54 UTC — pre-push (`main` → origin) @ `8f29605`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:54 UTC — commit `3bec7af`

- chore: PROJECT_CONTEXT for 8f29605


### 2026-04-09 22:54 UTC — pre-push (`main` → origin) @ `3bec7af`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:54 UTC — commit `46d50cb`

- chore: PROJECT_CONTEXT for 3bec7af


### 2026-04-09 22:55 UTC — pre-push (`main` → origin) @ `46d50cb`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:55 UTC — commit `498b718`

- chore: PROJECT_CONTEXT for 46d50cb


### 2026-04-09 22:55 UTC — pre-push (`main` → origin) @ `498b718`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:55 UTC — commit `90e2bd2`

- chore: PROJECT_CONTEXT for 498b718


### 2026-04-09 22:55 UTC — pre-push (`main` → origin) @ `90e2bd2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:55 UTC — commit `2e3f902`

- chore: PROJECT_CONTEXT for 90e2bd2


### 2026-04-09 22:55 UTC — pre-push (`main` → origin) @ `2e3f902`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:55 UTC — commit `5bec5ca`

- chore: PROJECT_CONTEXT for 2e3f902


### 2026-04-09 22:55 UTC — pre-push (`main` → origin) @ `5bec5ca`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:56 UTC — commit `5c24fe5`

- chore: PROJECT_CONTEXT for 5bec5ca


### 2026-04-09 22:56 UTC — pre-push (`main` → origin) @ `5c24fe5`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 22:56 UTC — commit `3b3767b`

- chore: PROJECT_CONTEXT for 5c24fe5


### 2026-04-09 22:56 UTC — commit `c34f72a`

- chore: PROJECT_CONTEXT post-commit for 3b3767b


### 2026-04-09 23:05 UTC — commit `1cfdb4c`

- feat(admin): add All option to device/SIM purpose scope filter


### 2026-04-09 23:05 UTC — pre-push (`main` → origin) @ `1cfdb4c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 23:05 UTC — commit `99f7a8d`

- chore: sync PROJECT_CONTEXT after commit hook


### 2026-04-09 23:05 UTC — pre-push (`main` → origin) @ `99f7a8d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 23:05 UTC — commit `df2088c`

- chore: PROJECT_CONTEXT for 99f7a8d


### 2026-04-09 23:05 UTC — pre-push (`main` → origin) @ `df2088c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-09 23:05 UTC — commit `d63badf`

- chore: PROJECT_CONTEXT hook output


### 2026-04-09 23:05 UTC — pre-push (`main` → origin) @ `d63badf`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 11:14 UTC — commit `e2a8720`

- feat(admin): fleet chart, device lifecycle, customer fields, Invoiless sync


### 2026-04-10 11:14 UTC — pre-push (`main` → origin) @ `e2a8720`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 11:14 UTC — commit `8c4ce5e`

- chore: PROJECT_CONTEXT for e2a8720


### 2026-04-10 11:14 UTC — pre-push (`main` → origin) @ `8c4ce5e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 11:15 UTC — commit `73bfbff`

- chore: PROJECT_CONTEXT for 8c4ce5e


### 2026-04-10 11:15 UTC — pre-push (`main` → origin) @ `73bfbff`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 11:15 UTC — commit `bd012a1`

- chore: PROJECT_CONTEXT for 73bfbff


### 2026-04-10 11:15 UTC — pre-push (`main` → origin) @ `bd012a1`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 11:16 UTC — commit `b4aba9e`

- chore: PROJECT_CONTEXT after bd012a1


### 2026-04-10 11:16 UTC — pre-push (`main` → origin) @ `b4aba9e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 11:16 UTC — commit `2cd28df`

- chore: PROJECT_CONTEXT for b4aba9e


### 2026-04-10 11:16 UTC — pre-push (`main` → origin) @ `2cd28df`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 11:17 UTC — commit `20a654e`

- chore: PROJECT_CONTEXT for 2cd28df


### 2026-04-10 11:17 UTC — pre-push (`main` → origin) @ `20a654e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 11:17 UTC — commit `8b21874`

- chore: PROJECT_CONTEXT for 20a654e


### 2026-04-10 11:17 UTC — pre-push (`main` → origin) @ `8b21874`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 11:17 UTC — commit `f0b2dd6`

- chore: PROJECT_CONTEXT for 8b21874


### 2026-04-10 11:17 UTC — pre-push (`main` → origin) @ `f0b2dd6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 11:18 UTC — commit `5d55c7d`

- fix: remove localhost debug fetch from admin middleware


### 2026-04-10 11:18 UTC — pre-push (`main` → origin) @ `5d55c7d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 11:19 UTC — commit `524f8b0`

- chore: PROJECT_CONTEXT for 5d55c7d


### 2026-04-10 11:19 UTC — pre-push (`main` → origin) @ `524f8b0`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 11:32 UTC — commit `695a367`

- feat: fleet snapshot by segment; device object types; SMTP settings


### 2026-04-10 11:32 UTC — pre-push (`main` → origin) @ `695a367`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 11:32 UTC — commit `b2db335`

- chore: PROJECT_CONTEXT for 695a367


### 2026-04-10 11:32 UTC — pre-push (`main` → origin) @ `b2db335`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 12:19 UTC — commit `484b3d7`

- feat(admin): Vercel Blob for branding logo on serverless; doc env token


### 2026-04-10 12:20 UTC — pre-push (`main` → origin) @ `484b3d7`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 12:23 UTC — commit `8289953`

- chore: PROJECT_CONTEXT for 484b3d7


### 2026-04-10 12:23 UTC — pre-push (`main` → origin) @ `8289953`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 12:57 UTC — commit `570ee8f`

- perf(sims): parallel 1NCE API calls on SIM detail; index usedDataMB


### 2026-04-10 12:58 UTC — pre-push (`main` → origin) @ `570ee8f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 16:30 UTC — commit `e71ac22`

- feat(admin): TL Portal billing ledger UI for invoices


### 2026-04-10 16:30 UTC — commit `5ac1a18`

- feat(admin): TL Portal billing ledger UI for invoices


### 2026-04-10 16:31 UTC — pre-push (`main` → origin) @ `5ac1a18`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 16:36 UTC — commit `d3a9589`

- fix(admin): drop ledger wording on invoices page


### 2026-04-10 16:37 UTC — pre-push (`main` → origin) @ `d3a9589`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 16:42 UTC — commit `bc64cad`

- fix(admin): open Invoiless new invoice at app create URL


### 2026-04-10 16:42 UTC — pre-push (`main` → origin) @ `bc64cad`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-10 17:01 UTC — pre-push (`main` → origin) @ `7971634`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

### 2026-04-10 — feat(billing): wire Invoiless recurring ID to service assignments — `7971634`

- **Agent notes** — Option B billing integration hardening (Steps 2, 3, 5):
- `components/admin/device-service-assignment-edit-form.tsx` — added **Invoiless recurring ID** text field; saving writes `invoilessRecurringId` to the assignment row.
- `app/admin/devices/actions.ts` (`updateServiceAssignmentDates`) — parses and persists `invoilessRecurringId` (clear field to unlink).
- `app/admin/devices/[id]/edit/page.tsx` — passes `defaultInvoilessRecurringId` prop; uses `select` instead of `include` for the open assignment query so new field is available.
- `app/admin/customers/[id]/page.tsx` — service history table gains a **Billing** column: green "↻ Linked" badge (tooltip shows ID) when recurring is linked, dash otherwise; last payment status shown beneath when present.


### 2026-04-10 17:03 UTC — pre-push (`main` → origin) @ `45fa4c5`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

### 2026-04-10 — feat(devices): sortable Status and Assigned To columns — `45fa4c5`

- **Agent notes** — `components/admin/devices-table-client.tsx`:
- Status and Assigned To column headers are now clickable sort buttons with a `↑`/`↓` indicator.
- Click once to sort ascending; click again to toggle descending.
- Status sort uses a logical sequence: assigned → in stock → suspended → returned → decommissioned → lost.
- Assigned To sort is alphabetical by display name; unassigned devices always sort to the bottom.
- All sorting is client-side (no server round-trip); works alongside the existing search and purpose-scope filters.


### 2026-04-10 17:59 UTC — pre-push (`main` → origin) @ `cb1cced`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-11 10:36 UTC — commit `603fc8c`

- feat(cron): nightly 1NCE SIM import at ~AST midnight
- **Agent notes** — `lib/admin/one-nce-sims-sync.ts` (shared import + single-SIM sync + revalidate); `app/api/cron/nightly-sims-sync/route.ts` (GET, `Authorization: Bearer CRON_SECRET`, `maxDuration` 300); `vercel.json` cron `5 4 * * *` (04:05 UTC ≈ 00:05 AST); `app/admin/sims/actions.ts` delegates to lib; `.env.example` + `README.md` document `CRON_SECRET`.


### 2026-04-11 10:36 UTC — pre-push (`main` → origin) @ `603fc8c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-11 10:36 UTC — commit `b474e4e`

- docs: expand PROJECT_CONTEXT for nightly SIM cron commit


### 2026-04-11 10:36 UTC — pre-push (`main` → origin) @ `b474e4e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-11 23:19 UTC — commit `0898050`

- feat(register): public registration queue and subscription plans CRUD
- **Agent notes** — Prisma `SubscriptionOption`, `RegistrationRequest` (+ migration); public `app/register` + `submitRegistrationRequest`; `lib/register/build-registration-notes.ts`; admin `/admin/registration-requests` (list/detail, approve/reject, duplicate flags); `/admin/subscription-options` CRUD; sidebar **Registrations** / **Plans**; home **Register** link; `prisma/seed.ts` seeds four default plan labels when table empty; approve creates `Customer` with `from-registration` tag only (no Invoiless).


### 2026-04-11 23:19 UTC — pre-push (`main` → origin) @ `0898050`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-11 23:20 UTC — commit `960ea60`

- docs: PROJECT_CONTEXT agent notes for registration feature


### 2026-04-11 23:20 UTC — pre-push (`main` → origin) @ `960ea60`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 00:32 UTC — commit `c2ff96b`

- feat(admin): copy full /register URL on registration requests page
- **Agent notes** — `components/admin/copy-register-link-button.tsx` copies `origin + /register`; intro on `app/admin/registration-requests/page.tsx`.


### 2026-04-12 00:32 UTC — pre-push (`main` → origin) @ `c2ff96b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 00:32 UTC — commit `ffeea61`

- docs: PROJECT_CONTEXT for copy register link


### 2026-04-12 00:32 UTC — pre-push (`main` → origin) @ `ffeea61`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 00:36 UTC — commit `2835216`

- fix(settings): server action body limit for logo upload + blob error message
- **Agent notes** — `next.config.ts` `experimental.serverActions.bodySizeLimit: "3mb"` (default ~1mb multipart was rejecting 2mb-capable uploads); `uploadBrandingLogo` try/catch returns `{ error }` + Blob `contentType`; README Vercel Blob / redeploy note.


### 2026-04-12 00:36 UTC — pre-push (`main` → origin) @ `2835216`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 00:36 UTC — commit `818ddf3`

- docs: PROJECT_CONTEXT for logo upload fix


### 2026-04-12 00:36 UTC — pre-push (`main` → origin) @ `818ddf3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 00:39 UTC — commit `4c8aaea`

- feat(admin): dashboard SIM usage, pending registrations banner, nav


### 2026-04-12 00:40 UTC — pre-push (`main` → origin) @ `4c8aaea`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 00:45 UTC — commit `b6f8b7a`

- feat(plans): fixed 1/3/6/12 month tiers with editable USD price only


### 2026-04-12 00:45 UTC — pre-push (`main` → origin) @ `b6f8b7a`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 00:47 UTC — commit `e27c6e0`

- style(admin): reorder SIM vs services KPIs and add stat card accents


### 2026-04-12 00:47 UTC — pre-push (`main` → origin) @ `e27c6e0`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 00:48 UTC — commit `a5aaa81`

- fix(admin): move Plans nav under Settings submenu


### 2026-04-12 00:48 UTC — pre-push (`main` → origin) @ `a5aaa81`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 00:49 UTC — commit `c89fdf6`

- fix(build): migrate deploy before next build; dynamic /register


### 2026-04-12 00:49 UTC — pre-push (`main` → origin) @ `c89fdf6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 00:54 UTC — commit `205bbc1`

- fix(build): Neon migrate via prisma.config directUrl and run-build script


### 2026-04-12 00:54 UTC — pre-push (`main` → origin) @ `205bbc1`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 00:55 UTC — commit `0d64f20`

- chore(build): warn when migrate uses Neon pooler without DIRECT_URL


### 2026-04-12 00:55 UTC — pre-push (`main` → origin) @ `0d64f20`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 01:01 UTC — commit `c96bfec`

- docs: repair SQL and resolve steps for P3009 subscription migration


### 2026-04-12 01:01 UTC — pre-push (`main` → origin) @ `c96bfec`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 01:06 UTC — commit `d25a104`

- fix(docs): repair SQL drop NOT NULL on label before insert


### 2026-04-12 01:06 UTC — pre-push (`main` → origin) @ `d25a104`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 01:09 UTC — commit `6aa70c2`

- feat(plans): store and display subscription prices as XCD (rename priceUsd)


### 2026-04-12 01:09 UTC — pre-push (`main` → origin) @ `6aa70c2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 01:10 UTC — commit `ece47d8`

- fix(register): pluralize plan term labels (1 month / N months)


### 2026-04-12 01:10 UTC — pre-push (`main` → origin) @ `ece47d8`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 01:11 UTC — commit `fac9fc2`

- fix(register): remove footer home and admin login links


### 2026-04-12 01:11 UTC — pre-push (`main` → origin) @ `fac9fc2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 01:14 UTC — commit `f62af93`

- refactor(admin): top header nav; customers and SIMs updates; NCE token and gitignore


### 2026-04-12 01:15 UTC — pre-push (`main` → origin) @ `f62af93`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 01:15 UTC — commit `613b6bd`

- docs: PROJECT_CONTEXT pre-push hook for f62af93


### 2026-04-12 01:15 UTC — pre-push (`main` → origin) @ `613b6bd`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 01:15 UTC — commit `ffd3f3f`

- docs: PROJECT_CONTEXT hook for 613b6bd push


### 2026-04-12 01:15 UTC — pre-push (`main` → origin) @ `ffd3f3f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 01:16 UTC — commit `4c086bf`

- docs: PROJECT_CONTEXT hook for ffd3f3f push


### 2026-04-12 01:16 UTC — pre-push (`main` → origin) @ `4c086bf`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 01:16 UTC — commit `c5aca12`

- docs: PROJECT_CONTEXT pre-push for 4c086bf


### 2026-04-12 01:17 UTC — commit `d1ba631`

- docs: PROJECT_CONTEXT post-commit for c5aca12


### 2026-04-12 01:17 UTC — pre-push (`main` → origin) @ `d1ba631`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 11:26 UTC — commit `a536d48`

- fix(admin): restore sidebar navigation in layout


### 2026-04-12 11:26 UTC — pre-push (`main` → origin) @ `a536d48`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 11:27 UTC — commit `4b68da1`

- docs: PROJECT_CONTEXT for a536d48


### 2026-04-12 11:27 UTC — pre-push (`main` → origin) @ `4b68da1`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 11:34 UTC — commit `7ccec9a`

- fix(1nce): use api.1nce.com for OAuth token endpoint
- `lib/nce/token.ts`: `TOKEN_URL` → `https://api.1nce.com/management-api/oauth/token` (portal host returned 404 HTML on sync); token errors that return HTML show a short hint instead of dumping the page.


### 2026-04-12 11:42 UTC — commit `d6a2833`

- fix(build): harden Prisma migrate on Vercel (P1002)
- `scripts/run-build.mjs`: `migrate deploy` uses `DATABASE_URL` = `DIRECT_URL` when set; retries only on P1002 / advisory-lock messages (removed non-functional lock timeout env var).
- README: deploy notes updated for migrate behavior.


### 2026-04-12 11:43 UTC — commit `928e11b`

- docs: PROJECT_CONTEXT for d6a2833


### 2026-04-12 11:43 UTC — pre-push (`main` → origin) @ `928e11b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 11:47 UTC — commit `b704edc`

- fix(admin): registration approve/reject without redirect in server action
- `registration-review-state.ts`: initial state + `next` URL for client navigation after success; `actions.ts` returns `next` instead of `redirect()`; `RegistrationReviewForms` uses `router.push` when `next` is set.


### 2026-04-12 11:47 UTC — commit `502fbac`

- docs: PROJECT_CONTEXT for b704edc


### 2026-04-12 11:47 UTC — pre-push (`main` → origin) @ `502fbac`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 11:50 UTC — commit `fc9c4d8`

- fix(build): avoid recurring P1002 on Vercel migrate deploy
- `scripts/run-build.mjs`: on `VERCEL=1`, set `PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK=1` for migrate unless `TLPORTAL_KEEP_MIGRATE_ADVISORY_LOCK=1` or user already set the Prisma var; optional `SKIP_PRISMA_MIGRATE_ON_BUILD=1`; treat `pgbouncer=true` like pooler in the DIRECT_URL warning.
- README: P1002 causes, mitigations, and env tradeoffs.


### 2026-04-12 11:50 UTC — commit `d2b148a`

- docs: PROJECT_CONTEXT for fc9c4d8


### 2026-04-12 11:50 UTC — pre-push (`main` → origin) @ `d2b148a`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 11:55 UTC — commit `3688233`

- fix(1nce): send Basic Authorization header for OAuth token
- `lib/nce/token.ts`: `Authorization: Basic base64(client_id:client_secret)` + JSON `{ grant_type: "client_credentials" }` per 1NCE Dev Hub (fixes 400 Missing Authorization).


### 2026-04-12 11:55 UTC — commit `fdde090`

- docs: PROJECT_CONTEXT for 3688233


### 2026-04-12 11:55 UTC — pre-push (`main` → origin) @ `fdde090`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 12:04 UTC — commit `77f3184`

- feat(admin): first usage day + total MB from 1NCE usage window
- `lib/nce/sim-api.ts`: `summarizeUsageSeries()`; SIM detail usage query widened to ~180 days; UI shows first calendar day with reported usage + sum of daily MB in window (proxy for first data activity).


### 2026-04-12 12:04 UTC — commit `c291a7e`

- docs: PROJECT_CONTEXT for 77f3184


### 2026-04-12 12:04 UTC — pre-push (`main` → origin) @ `c291a7e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 12:46 UTC — commit `f5a7e81`

- feat(admin): URL-driven 1NCE SIM usage date range
- `lib/nce/sim-usage-range.ts`: resolve/clamp `usageFrom` / `usageTo` (`YYYY-MM-DD`); `SimUsageRangeControls` presets + custom apply; SIM detail page uses `searchParams` and README note.


### 2026-04-12 12:46 UTC — commit `e565ee3`

- docs: PROJECT_CONTEXT for f5a7e81


### 2026-04-12 12:46 UTC — pre-push (`main` → origin) @ `e565ee3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 13:02 UTC — commit `04743ab`

- feat(admin): next due visibility on dashboard and customers list
- `lib/admin/dashboard-stats.ts`: attention meta includes next due date; `upcomingBillItems` for active assignments with `nextDueDate`.
- `lib/admin/customer-table-rows.ts` + `/admin/customers`: `CustomersTable` with rollup, services, next due; sort soonest due first.


### 2026-04-12 13:02 UTC — commit `b4a0751`

- docs: PROJECT_CONTEXT for 04743ab


### 2026-04-12 13:02 UTC — pre-push (`main` → origin) @ `b4a0751`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-12 18:50 UTC — commit `65130a0`

- feat(admin): sidebar icons + collapsible nav
- `components/admin-nav-icons.tsx`: sidebar SVG set; `AdminSidebar` collapse toggle + `localStorage`; `AdminCreateMenu` positions flyout to the right when collapsed.


### 2026-04-12 18:51 UTC — commit `efec546`

- docs: PROJECT_CONTEXT for 65130a0


### 2026-04-12 18:51 UTC — pre-push (`main` → origin) @ `efec546`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 17:37 UTC — commit `07fae0e`

- feat(admin): sales proposals with PDF export
- **Agent notes:** Prisma models `Proposal`, `ProposalLineItem`, `ProposalVisualBlock` + migration `20260413180000_proposals`. Admin UI under `/admin/proposals` (list, new draft with defaults, full editor). PDF export `GET /api/admin/proposals/[id]/pdf` (jsPDF + autotable; optional logo + visual images). Env: `PROPOSAL_ISSUER_NAME`, `PROPOSAL_ISSUER_ADDRESS`; asset URLs for PDF use `NEXT_PUBLIC_APP_URL` or `APP_ORIGIN` when resolving relative paths.


### 2026-04-13 17:38 UTC — commit `f35598d`

- docs: PROJECT_CONTEXT agent notes for 07fae0e


### 2026-04-13 17:44 UTC — pre-push (`main` → origin) @ `f35598d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 17:52 UTC — commit `ee782a0`

- feat(proposals): PDF closer to commercial sample layout
- **Agent notes:** Cover mirrors sample flow (Proposal for / subject / commercial line); **Solution pricing** table + total row + italic footnotes; **Application feature set**; **Terms & conditions** with `---` block headings; page “— n of m —”; **Validity** + **Designated contact**. Default draft adds travel + AMC lines and longer terms. Existing DB proposals keep old text until edited.


### 2026-04-13 17:52 UTC — commit `eb11fc3`

- docs: PROJECT_CONTEXT for ee782a0


### 2026-04-13 17:52 UTC — pre-push (`main` → origin) @ `eb11fc3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 17:59 UTC — commit `b3e9a86`

- feat(proposals): visual blocks — timeline, half-width pairs, alt text
- **Agent notes:** Migration `20260414120000_proposal_visual_kind_layout`. `ProposalVisualBlock`: `kind`, `layout`, `imageAlt`, `timelineSteps` (JSON). PDF pairs consecutive `half_width` media blocks; `timeline` renders a 3+ step strip. Default proposal seeds six visuals (platform, alerts + FleetGuardian pair, trip, install, timeline) with placeholders and alts. Existing proposals: new columns default to media/full; re-save to add timeline/steps in DB.


### 2026-04-13 17:59 UTC — commit `b12af52`

- docs: PROJECT_CONTEXT for b3e9a86


### 2026-04-13 17:59 UTC — pre-push (`main` → origin) @ `b12af52`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 18:02 UTC — commit `c278b5c`

- feat(admin): private Blob branding; trim SIM usage copy; responsive note
- **Agent notes:** Vercel Blob private stores: `put` retries with `access: "private"` when public is rejected; DB uses `private:` prefix on blob URL; `GET /api/branding/logo` streams via `@vercel/blob` `get` for signed-in admins; proposal PDF uses `getBrandingLogoStored` + SDK `get` in `fetchImageAsLogo`. SIM detail page: removed usage help paragraph and `rangeSummary` from `SimUsageRangeControls`. `AGENTS.md` responsive layout note; `.env.example` mentions private Blob stores.


### 2026-04-13 18:03 UTC — commit `00f35dc`

- docs: PROJECT_CONTEXT for c278b5c


### 2026-04-13 18:03 UTC — pre-push (`main` → origin) @ `00f35dc`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 18:16 UTC — commit `473cb0d`

- style(proposals): PDF pricing like sample — emerald theme, 2-col table
- **Agent notes:** Letterhead: centered logo + issuer when logo exists. **Solution pricing** underlined; **Commercial proposal – …** centered above table. Two-column pricing (`Product / service details` | `Price in {currency} (per-unit)`), line detail + qty breakdown in left cell, bold line total right; emerald-50 header / borders / stripes (`lib/proposals/pdf.ts` `THEME`). Amounts `toLocaleString('en-029')` for Caribbean-style grouping.


### 2026-04-13 18:16 UTC — commit `8954d5b`

- docs: PROJECT_CONTEXT for 473cb0d


### 2026-04-13 18:16 UTC — pre-push (`main` → origin) @ `8954d5b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 18:21 UTC — commit `60ddf00`

- fix(proposals): Ellodane Enterprises legal entity vs Track Lucia brand
- **Agent notes:** `getProposalIssuerBlock()` returns `legalName` (default Ellodane Enterprises), `brandLine` (default Track Lucia), `addressLines`. Env: `PROPOSAL_LEGAL_NAME`, `PROPOSAL_BRAND_TAGLINE` (empty or `-` hides brand line), `PROPOSAL_ISSUER_NAME` (alias), `PROPOSAL_ISSUER_ADDRESS`. PDF shows legal + italic brand under logo; validity names legal entity. Default draft terms add “Parties and branding”; limitations/liability name Ellodane. `.env.example` documents vars.


### 2026-04-13 18:21 UTC — commit `1546e1d`

- docs: PROJECT_CONTEXT for 60ddf00


### 2026-04-13 18:21 UTC — pre-push (`main` → origin) @ `1546e1d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 — commit `dcc0b2a`

- feat(proposals): Word (.docx) export alongside PDF
- **Agent notes:** `lib/proposals/docx.ts` mirrors PDF sections (issuer/letterhead, client block, overview, solution pricing table, footnote, feature bullets, visual blocks including half-width pairs and timeline strip, assumptions, next steps, `---`-split terms, validity, designated contact; footer “— n of m —”). `GET /api/admin/proposals/[id]/docx` returns `application/vnd.openxmlformats-officedocument.wordprocessingml.document`. Admin editor: **Download Word** next to **Download PDF**. Dependency: `docx` (^9.6.1).


### 2026-04-13 19:00 UTC — commit `935b159`

- docs: PROJECT_CONTEXT for dcc0b2a


### 2026-04-13 19:00 UTC — pre-push (`main` → origin) @ `935b159`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 19:00 UTC — commit `57b7eba`

- docs: dedupe PROJECT_CONTEXT dcc0b2a hook line


### 2026-04-13 19:00 UTC — pre-push (`main` → origin) @ `57b7eba`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 19:01 UTC — commit `f4c7dea`

- docs: PROJECT_CONTEXT for 57b7eba


### 2026-04-13 19:01 UTC — pre-push (`main` → origin) @ `f4c7dea`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 19:01 UTC — commit `ccd9987`

- docs: PROJECT_CONTEXT for f4c7dea


### 2026-04-13 19:01 UTC — commit `a2a3c7d`

- docs: PROJECT_CONTEXT for ccd9987


### 2026-04-13 19:55 UTC — commit `6e885c1`

- fix(proposals): PDF/DOCX match approved template copy and layout
- **Agent notes:** `lib/proposals/proposal-template.ts` holds static template strings (letterhead, headings, footer `-- n of m --`, validity Track Lucia + `{{days}}`, designated-contact labels). PDF/DOCX: repeating two-line letterhead;3-column pricing + QTY + `Price/(currency) Total`; feature block + installation subsection inside table; neutral gray styling (no emerald); footer and validity wording per template. Default draft (`default-draft.ts`) text, terms, line-item descriptions, visuals order (incl. Install block + timeline steps), and pricing footnote line aligned to the approved PDF. **Existing proposals** in DB keep prior field values until edited.


### 2026-04-13 20:09 UTC — commit `a77d3db`

- fix(proposals): cover page layout — header logo, centered title and product mark, footer
- **Agent notes:** Page 1 only: Ellodane (or `PROPOSAL_PDF_HEADER_LOGO`) top-left; centered grey “Proposal for”, bold title, then Track Lucia mark from `PROPOSAL_PDF_CENTER_LOGO` or default fetch `public/proposals/track-lucia-cover.png` (add PNG there); left “Prepared for” + client fields (only variable block on cover). Footer on page 1: centered Ellodane + contact line above `-- n of m --`; inner pages unchanged (top letterhead + page footer). `lib/proposals/proposal-cover-assets.ts`. Word export mirrors the same cover order.


### 2026-04-13 20:15 UTC — commit `37ec8e9`

- feat(proposals): cover sample PDF route and editor link


### 2026-04-13 20:15 UTC — pre-push (`main` → origin) @ `37ec8e9`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 20:23 UTC — commit `4942377`

- fix(proposals): load public logos from disk; lower cover Prepared-for


### 2026-04-13 20:23 UTC — pre-push (`main` → origin) @ `4942377`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 20:23 UTC — commit `7fec310`

- docs: PROJECT_CONTEXT for 4942377


### 2026-04-13 20:24 UTC — pre-push (`main` → origin) @ `7fec310`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 20:24 UTC — commit `b1c3de4`

- docs: PROJECT_CONTEXT for 7fec310


### 2026-04-13 20:24 UTC — pre-push (`main` → origin) @ `b1c3de4`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 20:25 UTC — commit `643b529`

- docs: PROJECT_CONTEXT for b1c3de4


### 2026-04-13 20:25 UTC — pre-push (`main` → origin) @ `643b529`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 20:25 UTC — commit `18c0a16`

- docs: PROJECT_CONTEXT for 643b529


### 2026-04-13 20:30 UTC — commit `2f390e2`

- fix(proposals): larger cover mark, lower Prepared-for


### 2026-04-13 20:30 UTC — pre-push (`main` → origin) @ `2f390e2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 20:40 UTC — commit `d363f87`

- fix(proposals): double Track Lucia cover mark size


### 2026-04-13 20:40 UTC — pre-push (`main` → origin) @ `d363f87`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 20:55 UTC — commit `f6bd67f`

- feat(proposals): page-2 inner layout PDF sample


### 2026-04-13 20:55 UTC — pre-push (`main` → origin) @ `f6bd67f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-13 — Proposal PDF visual images: snapshot + reliability plan (agent; uncommitted until you commit)

- **Snapshot of what was “working” before this pass:** Upload wrote files under `public/uploads/proposals/`, the editor saved `/uploads/…` in `ProposalVisualBlock.imageUrl`, auto-save-after-upload ran, PDF/DOCX used `fetchImageAsLogo` (read `public/` from disk first, then HTTP from `resolveAssetFetchOrigin`), and visual bitmaps were keyed by `sortOrder`. Origin resolution used `Host` (and env fallbacks). Despite that, some environments (e.g. dev on non-default ports, `cwd` vs real `public/`, or subtle map/type issues) still produced PDFs with placeholders only.
- **New plan (implemented in this pass):**
  - **Inline embed for typical screenshots:** Local uploads of **PNG/JPEG ≤ ~2.5 MB** now set `imageUrl` to a **`data:image/...;base64,...`** string (file is still written to `public/uploads/proposals/` as a backup). PDF export parses data URLs directly — **no disk path, no HTTP, no port**.
  - **`fetchImageAsLogo`:** Handles `data:image/png` and `data:image/jpeg` first; tries multiple candidate `public/` roots (`TL_PUBLIC_ROOT`, `cwd/public`, `cwd/../public`); keeps blob + http paths as before.
  - **Stable map keys:** PDF/DOCX use `Number(sortOrder)` when populating and reading the visual image map.
  - **Origin fallback:** `resolveAssetFetchOrigin` also uses **`Referer`** when `Host` is missing.
  - **Editor:** If `imageUrl` is inline (`data:image/…`), show a short confirmation + **Remove image** instead of a huge text field.


### 2026-04-14 — Proposal PDF: static “Platform at a glance” image (agent; uncommitted until you commit)

- **Committed asset:** `public/uploads/proposals/static/platform-at-a-glance.png` (dashboard screenshot; replace file to update art).
- **Export behavior:** `lib/proposals/proposal-static-visuals.ts` maps title **Platform at a glance** (case-insensitive) to that path; PDF and DOCX routes use `effectiveVisualImageUrlForExport()` so this **overrides** DB `imageUrl` for that section.


### 2026-04-15 11:14 UTC — commit `dcda859`

- feat: device list copy controls; proposal PDFs and static visuals


### 2026-04-15 11:14 UTC — pre-push (`main` → origin) @ `dcda859`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-15 11:15 UTC — commit `baacfd4`

- docs: project context log (commit + pre-push for dcda859)


### 2026-04-15 11:15 UTC — pre-push (`main` → origin) @ `baacfd4`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-15 11:18 UTC — commit `cdf90cc`

- Revert "docs: project context log (baacfd4 push)"


### 2026-04-15 11:18 UTC — pre-push (`main` → origin) @ `cdf90cc`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-15 17:26 UTC — commit `8c0701c`

- feat(admin): Invoiless invoices in TL Portal and device SIM workflows


### 2026-04-15 17:26 UTC — pre-push (`main` → origin) @ `8c0701c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-16 16:45 UTC — commit `5482ca3`

- feat(admin): billing terms, device names, Invoiless retainers, renewal doc


### 2026-04-16 16:45 UTC — pre-push (`main` → origin) @ `5482ca3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-16 16:45 UTC — commit `b995f56`

- docs: project context log (pre-push5482ca3)


### 2026-04-16 16:45 UTC — pre-push (`main` → origin) @ `b995f56`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-16 16:46 UTC — commit `87a7808`

- docs: project context log (b995f56 commit + pre-push)


### 2026-04-16 16:46 UTC — pre-push (`main` → origin) @ `87a7808`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-16 16:46 UTC — commit `24d9823`

- docs: project context log (87a7808)


### 2026-04-16 16:46 UTC — pre-push (`main` → origin) @ `24d9823`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-16 16:47 UTC — commit `a59c07f`

- docs: project context log (24d9823 pre-push)


### 2026-04-16 16:47 UTC — pre-push (`main` → origin) @ `a59c07f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-16 16:47 UTC — commit `e98d7d9`

- docs: project context log (a59c07f)


### 2026-04-16 16:47 UTC — pre-push (`main` → origin) @ `e98d7d9`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-16 16:47 UTC — commit `c0a5028`

- docs: project context log (e98d7d9)


### 2026-04-16 16:47 UTC — pre-push (`main` → origin) @ `c0a5028`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-16 16:48 UTC — commit `2f858af`

- docs: project context log (c0a5028)


### 2026-04-16 16:48 UTC — pre-push (`main` → origin) @ `2f858af`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-16 16:48 UTC — commit `6e0eceb`

- docs: project context log (2f858af)


### 2026-04-16 16:48 UTC — pre-push (`main` → origin) @ `6e0eceb`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-17 14:27 UTC — commit `59a8a83`

- feat: prioritize billing visibility and persist login choice


### 2026-04-17 14:27 UTC — commit `8836a3f`

- docs: project context log (59a8a83)


### 2026-04-17 14:27 UTC — pre-push (`main` → origin) @ `8836a3f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-21 21:30 UTC — commit `5a8de5c`

- feat(admin): configurable branding logo size (XL/L/M/S)


### 2026-04-21 21:31 UTC — pre-push (`main` → origin) @ `5a8de5c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-21 21:32 UTC — commit `42f79e6`

- docs: project context log (5a8de5c)


### 2026-04-21 21:32 UTC — pre-push (`main` → origin) @ `42f79e6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-21 21:35 UTC — commit `77b7b08`

- docs: project context log (42f79e6)


### 2026-04-21 21:35 UTC — pre-push (`main` → origin) @ `77b7b08`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-21 22:28 UTC — commit `d5eccda`

- fix(build): add InactivityTimeout client and auth touch API


### 2026-04-21 22:28 UTC — pre-push (`main` → origin) @ `d5eccda`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-28 14:05 UTC — commit `baa2302`

- fix(admin): show only unallocated SIMs in device swap list


### 2026-04-28 14:05 UTC — pre-push (`main` → origin) @ `baa2302`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-04-28 14:32 UTC — commit `90b30c2`

- feat(admin): add super-admin user management and SIM ICCID copy action


### 2026-04-28 14:33 UTC — pre-push (`main` → origin) @ `90b30c2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 13:15 UTC — commit `aa67d52`

- feat(billing): Phase 1 Stripe subscriptions and TL CustomerSubscription
- Vendor foundation: BillingAccount, BillingInvoice mirror, Stripe Checkout/webhooks, admin billing tab, CustomerSubscription (TL source of truth), fleet health, GPS device links, billing ports/adapters, and architecture docs.
- Prisma migrations: vendor foundation, Stripe billing, stripe monthly rate, billing invoice mirror, customer subscription.


### 2026-05-21 13:15 UTC — pre-push (`main` → origin) @ `aa67d52`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 13:15 UTC — commit `951ea60`

- docs: project context log (aa67d52)


### 2026-05-21 13:15 UTC — pre-push (`main` → origin) @ `951ea60`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 13:16 UTC — commit `fb38534`

- docs: project context log (951ea60)


### 2026-05-21 13:16 UTC — pre-push (`main` → origin) @ `fb38534`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 14:17 UTC — commit `dbaae99`

- feat(billing): Stripe Checkout recovery emails (Phase 2)
- Checkout `after_expiration.recovery`; webhook `checkout.session.expired` emails recovery URL; admin copy for 24h / 30-day links.


### 2026-05-21 14:17 UTC — pre-push (`main` → origin) @ `dbaae99`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 14:18 UTC — commit `2847309`

- docs: project context log (dbaae99)


### 2026-05-21 14:18 UTC — pre-push (`main` → origin) @ `2847309`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 14:18 UTC — commit `9ded965`

- docs: project context log (2847309)


### 2026-05-21 14:18 UTC — pre-push (`main` → origin) @ `9ded965`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 15:17 UTC — commit `80198b1`

- feat(settings): add SMTP test send in admin settings


### 2026-05-21 15:17 UTC — commit `7048135`

- docs: project context log (80198b1)


### 2026-05-21 15:17 UTC — pre-push (`main` → origin) @ `7048135`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 15:17 UTC — commit `a8c0c87`

- docs: project context log (7048135)


### 2026-05-21 15:17 UTC — pre-push (`main` → origin) @ `a8c0c87`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 15:18 UTC — commit `eb51647`

- docs: project context log (a8c0c87)


### 2026-05-21 15:18 UTC — pre-push (`main` → origin) @ `eb51647`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 15:31 UTC — commit `3dd3334`

- feat(billing): Phase 3 catalog pricing per vehicle and tier
- SubscriptionCatalogPrice matrix (30/25/20 XCD tiers × 1/3/6/12 mo); Checkout catalog Price × vehicle quantity; dynamic fallback for custom rates; admin catalog editor on subscription options.


### 2026-05-21 15:31 UTC — pre-push (`main` → origin) @ `3dd3334`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 15:32 UTC — commit `350ba55`

- docs: project context log (3dd3334)


### 2026-05-21 15:32 UTC — pre-push (`main` → origin) @ `350ba55`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 15:58 UTC — commit `42b8331`

- docs: project context log (350ba55)


### 2026-05-21 15:58 UTC — pre-push (`main` → origin) @ `42b8331`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 15:58 UTC — commit `dfa04ae`

- docs: project context log (42b8331)


### 2026-05-21 15:58 UTC — pre-push (`main` → origin) @ `dfa04ae`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 16:10 UTC — commit `5154b4c`

- feat(billing): Phase 4 lifecycle setup without auto-checkout


### 2026-05-21 16:10 UTC — pre-push (`main` → origin) @ `5154b4c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 16:10 UTC — commit `4ce3caf`

- docs: project context log (5154b4c)


### 2026-05-21 16:10 UTC — pre-push (`main` → origin) @ `4ce3caf`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 16:42 UTC — commit `1079644`

- feat(billing): Phase 5 mirror Stripe paid invoices to Invoiless


### 2026-05-21 16:42 UTC — commit `704929e`

- feat(ops): Phase 6 renewal mark paid and Stripe auto-advance


### 2026-05-21 16:42 UTC — pre-push (`main` → origin) @ `704929e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 16:42 UTC — commit `8560074`

- docs: project context log (704929e)


### 2026-05-21 16:42 UTC — pre-push (`main` → origin) @ `8560074`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 16:44 UTC — commit `9ea20c4`

- feat(billing): Phase 7 Invoiless accounting hardening


### 2026-05-21 16:45 UTC — pre-push (`main` → origin) @ `9ea20c4`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 16:45 UTC — commit `d35f86e`

- docs: project context log (9ea20c4)


### 2026-05-21 16:45 UTC — pre-push (`main` → origin) @ `d35f86e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 17:03 UTC — commit `61c578c`

- docs(billing): agent handoff for phases 1-7


### 2026-05-21 17:03 UTC — pre-push (`main` → origin) @ `61c578c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-21 17:03 UTC — commit `8e65156`

- docs: project context log (61c578c)


### 2026-05-21 17:03 UTC — pre-push (`main` → origin) @ `8e65156`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 08:59 UTC — commit `e080228`

- feat(billing): TL paid invoice PDFs with TL-INV numbering


### 2026-05-22 09:00 UTC — commit `434129e`

- feat(billing): TL paid invoice PDFs with TL-INV numbering


### 2026-05-22 09:00 UTC — commit `7067c64`

- feat(billing): TL paid invoice PDFs with TL-INV numbering


### 2026-05-22 09:00 UTC — pre-push (`main` → origin) @ `7067c64`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 09:01 UTC — commit `453f5c1`

- docs: project context log (7067c64)


### 2026-05-22 09:01 UTC — pre-push (`main` → origin) @ `453f5c1`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 09:04 UTC — commit `105130a`

- fix(billing): move Invoiless preview URL out of server-only module


### 2026-05-22 09:04 UTC — pre-push (`main` → origin) @ `105130a`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 09:31 UTC — commit `e3b6f67`

- feat(broadcast): template library with test email (phase 1a)


### 2026-05-22 09:32 UTC — commit `a739e7c`

- refactor(admin): billing page IA slice 1


### 2026-05-22 09:32 UTC — pre-push (`main` → origin) @ `a739e7c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 09:32 UTC — pre-push (`main` → origin) @ `a739e7c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 09:32 UTC — commit `3b85623`

- docs: project context log (a739e7c)


### 2026-05-22 09:32 UTC — pre-push (`main` → origin) @ `3b85623`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 09:41 UTC — commit `63442a6`

- feat(broadcast): mass email campaigns with batched send (phase 1b)


### 2026-05-22 09:41 UTC — pre-push (`main` → origin) @ `63442a6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 09:45 UTC — commit `5cd8620`

- fix(devices): avoid redirect in useActionState device forms


### 2026-05-22 09:45 UTC — pre-push (`main` → origin) @ `5cd8620`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 09:46 UTC — commit `d4ebba2`

- docs: project context log (5cd8620)


### 2026-05-22 09:46 UTC — pre-push (`main` → origin) @ `d4ebba2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 09:46 UTC — commit `2a04fa2`

- docs: project context log (d4ebba2)


### 2026-05-22 09:46 UTC — pre-push (`main` → origin) @ `2a04fa2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 09:47 UTC — commit `455f6a8`

- chore: sync PROJECT_CONTEXT log


### 2026-05-22 09:47 UTC — pre-push (`main` → origin) @ `455f6a8`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 09:47 UTC — commit `ad1f47a`

- chore: sync PROJECT_CONTEXT after push log


### 2026-05-22 09:47 UTC — pre-push (`main` → origin) @ `ad1f47a`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 09:48 UTC — commit `355af9b`

- chore: project context log (ad1f47a)


### 2026-05-22 09:48 UTC — pre-push (`main` → origin) @ `355af9b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 09:53 UTC — commit `f18238c`

- refactor(admin): billing checkout hero slice 2


### 2026-05-22 09:53 UTC — pre-push (`main` → origin) @ `f18238c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 09:53 UTC — commit `406a65e`

- docs: project context log (f18238c)


### 2026-05-22 09:53 UTC — pre-push (`main` → origin) @ `406a65e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 09:57 UTC — commit `20954be`

- fix(devices): refresh in place when saving billing term


### 2026-05-22 09:57 UTC — pre-push (`main` → origin) @ `20954be`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 09:57 UTC — commit `5df9459`

- docs: project context log (20954be)


### 2026-05-22 09:57 UTC — pre-push (`main` → origin) @ `5df9459`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 10:15 UTC — commit `f1af6c5`

- Refine paid invoice PDF layout to match Invoiceless style.


### 2026-05-22 10:15 UTC — pre-push (`main` → origin) @ `f1af6c5`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 10:15 UTC — commit `a9a7020`

- docs: project context log (f1af6c5)


### 2026-05-22 10:15 UTC — pre-push (`main` → origin) @ `a9a7020`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 10:16 UTC — commit `74279d4`

- docs: project context log (a9a7020)


### 2026-05-22 10:16 UTC — pre-push (`main` → origin) @ `74279d4`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 10:16 UTC — commit `3c977af`

- docs: project context log (74279d4)


### 2026-05-22 10:16 UTC — pre-push (`main` → origin) @ `3c977af`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 10:17 UTC — commit `ce90787`

- docs: project context log (3c977af)


### 2026-05-22 10:17 UTC — pre-push (`main` → origin) @ `ce90787`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 10:23 UTC — commit `e416ab3`

- fix(admin): move checkout helper text above payment form


### 2026-05-22 10:23 UTC — pre-push (`main` → origin) @ `e416ab3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 10:24 UTC — commit `15fd1c0`

- docs: project context log (e416ab3)


### 2026-05-22 10:24 UTC — pre-push (`main` → origin) @ `15fd1c0`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 10:39 UTC — commit `98f7d60`

- chore: trigger Vercel production redeploy


### 2026-05-22 10:39 UTC — pre-push (`main` → origin) @ `98f7d60`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 10:39 UTC — commit `c3a34f4`

- docs: project context log (98f7d60)


### 2026-05-22 10:39 UTC — pre-push (`main` → origin) @ `c3a34f4`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 10:44 UTC — commit `e648390`

- fix(vercel): daily broadcast cron for Hobby plan limit


### 2026-05-22 10:45 UTC — pre-push (`main` → origin) @ `e648390`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 10:45 UTC — commit `8894fb5`

- docs: env example for broadcast cron batch; context log (e648390)


### 2026-05-22 10:45 UTC — pre-push (`main` → origin) @ `8894fb5`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 10:53 UTC — commit `83a5b9e`

- docs: Vercel Hobby cron deploy blocker for agents


### 2026-05-22 10:53 UTC — pre-push (`main` → origin) @ `83a5b9e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 10:54 UTC — commit `a8695ae`

- docs: project context log (83a5b9e)


### 2026-05-22 10:54 UTC — pre-push (`main` → origin) @ `a8695ae`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 10:57 UTC — commit `b117d15`

- fix(billing): serialize invoice Decimal for client list


### 2026-05-22 10:57 UTC — pre-push (`main` → origin) @ `b117d15`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 11:39 UTC — commit `c58d16b`

- refactor(admin): tighten customer overview dashboard


### 2026-05-22 11:40 UTC — pre-push (`main` → origin) @ `c58d16b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 11:40 UTC — commit `cc2c0d6`

- docs: project context log (c58d16b)


### 2026-05-22 11:40 UTC — pre-push (`main` → origin) @ `cc2c0d6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 11:44 UTC — commit `554250a`

- fix(billing): avoid checkout action 500 from early revalidate


### 2026-05-22 11:44 UTC — pre-push (`main` → origin) @ `554250a`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 11:44 UTC — commit `8192be9`

- docs: project context log (554250a)


### 2026-05-22 11:44 UTC — pre-push (`main` → origin) @ `8192be9`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 22:55 UTC — commit `884b4f5`

- fix(billing): move renewal action initial state out of use server


### 2026-05-22 22:55 UTC — pre-push (`main` → origin) @ `884b4f5`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 23:09 UTC — commit `9055ccf`

- docs(billing): lock one-off charges to Admin Invoices module


### 2026-05-22 23:09 UTC — commit `fac7392`

- docs(billing): lock one-off charges to Admin Invoices module


### 2026-05-22 23:10 UTC — pre-push (`main` → origin) @ `fac7392`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-22 23:10 UTC — commit `2ec54a9`

- docs: project context log (fac7392)


### 2026-05-22 23:10 UTC — pre-push (`main` → origin) @ `2ec54a9`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-23 02:26 UTC — commit `e501442`

- feat(admin): customers device expand, invoice date, drop subscriptions hub


### 2026-05-23 02:26 UTC — pre-push (`main` → origin) @ `e501442`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-23 02:27 UTC — commit `be23868`

- fix(admin): invoice date field and standard-only create form UI


### 2026-05-23 02:27 UTC — pre-push (`main` → origin) @ `be23868`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-23 02:27 UTC — commit `1721dad`

- docs: project context log (be23868)


### 2026-05-23 02:27 UTC — pre-push (`main` → origin) @ `1721dad`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-23 11:27 UTC — commit `3558d4d`

- fix(admin): fleet health accepts 1NCE Enabled/Activated SIMs


### 2026-05-23 11:27 UTC — commit `cf369a9`

- docs: project context log (3558d4d)


### 2026-05-23 11:28 UTC — pre-push (`main` → origin) @ `cf369a9`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-23 11:28 UTC — commit `7cfb060`

- docs: project context log (cf369a9)


### 2026-05-23 11:28 UTC — pre-push (`main` → origin) @ `7cfb060`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-23 11:28 UTC — commit `fa34f7d`

- docs: project context log (7cfb060)


### 2026-05-23 11:29 UTC — pre-push (`main` → origin) @ `fa34f7d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-23 11:44 UTC — commit `c58a2fd`

- feat(admin): Traqcare copy buttons and billing ribbon spacing


### 2026-05-23 11:45 UTC — pre-push (`main` → origin) @ `c58a2fd`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-23 11:45 UTC — commit `2ce26ad`

- docs: project context log (c58a2fd)


### 2026-05-23 11:45 UTC — pre-push (`main` → origin) @ `2ce26ad`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-24 13:17 UTC — commit `3067766`

- feat(register): optional additional users field


### 2026-05-24 13:17 UTC — pre-push (`main` → origin) @ `3067766`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-24 13:18 UTC — commit `d8fef53`

- docs: project context log (3067766)


### 2026-05-24 13:18 UTC — pre-push (`main` → origin) @ `d8fef53`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-24 13:18 UTC — commit `ce60f5b`

- docs: project context log (d8fef53)


### 2026-05-24 13:18 UTC — pre-push (`main` → origin) @ `ce60f5b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-24 13:18 UTC — commit `da4df03`

- docs: project context log (ce60f5b)


### 2026-05-24 13:18 UTC — pre-push (`main` → origin) @ `da4df03`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-24 14:18 UTC — commit `9a78e8d`

- fix(register): place additional users below vehicle details


### 2026-05-24 14:18 UTC — pre-push (`main` → origin) @ `9a78e8d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-24 14:18 UTC — commit `b729d4a`

- docs: project context log (9a78e8d)


### 2026-05-24 14:18 UTC — pre-push (`main` → origin) @ `b729d4a`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-29 10:56 UTC — commit `c5f058f`

- feat(billing): WhatsApp renewal reminders and staff pay-link alerts


### 2026-05-29 10:56 UTC — pre-push (`main` → origin) @ `c5f058f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-29 10:56 UTC — commit `f796066`

- docs: project context log (c5f058f)


### 2026-05-29 10:56 UTC — pre-push (`main` → origin) @ `f796066`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-29 11:39 UTC — commit `ff3fcb2`

- feat(billing): WhatsApp on Stripe payment link and new invoices


### 2026-05-29 11:39 UTC — pre-push (`main` → origin) @ `ff3fcb2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-29 11:39 UTC — commit `8b4471f`

- docs: project context log (ff3fcb2)


### 2026-05-29 11:39 UTC — pre-push (`main` → origin) @ `8b4471f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-29 11:46 UTC — commit `1d2a097`

- feat(billing): preview email and WhatsApp before sending payment link


### 2026-05-29 11:46 UTC — pre-push (`main` → origin) @ `1d2a097`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-29 11:46 UTC — commit `d6cb459`

- docs: project context log (1d2a097)


### 2026-05-29 11:47 UTC — pre-push (`main` → origin) @ `d6cb459`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-05-30 19:32 UTC — commit `c47bb2c`

- feat(billing): auto-email paid receipts and enlarge invoice logo


### 2026-05-30 19:33 UTC — commit `22a1601`

- docs: project context log (c47bb2c)


### 2026-05-30 19:34 UTC — pre-push (`main` → origin) @ `22a1601`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-05 09:51 UTC — commit `362232e`

- Reorder Manage device sections for a clearer setup flow.


### 2026-06-05 09:51 UTC — pre-push (`main` → origin) @ `362232e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-10 08:37 UTC — commit `62b4647`

- Move Needs attention beside Devices needing review on admin dashboard.


### 2026-06-10 08:37 UTC — pre-push (`main` → origin) @ `62b4647`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-10 08:38 UTC — commit `6c4d6c4`

- feat(billing): optional next-due date on manual mark paid


### 2026-06-10 08:38 UTC — pre-push (`main` → origin) @ `6c4d6c4`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-10 08:38 UTC — commit `0b2ee8d`

- docs: project context log (6c4d6c4)


### 2026-06-10 08:38 UTC — pre-push (`main` → origin) @ `0b2ee8d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-10 08:39 UTC — commit `b4f5569`

- docs: project context log (0b2ee8d)


### 2026-06-10 08:39 UTC — pre-push (`main` → origin) @ `b4f5569`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-18 13:28 UTC — commit `c4680f1`

- feat(customers): add archive for churned accounts


### 2026-06-18 13:29 UTC — commit `768fb5f`

- docs: project context log (c4680f1)


### 2026-06-18 13:29 UTC — pre-push (`main` → origin) @ `768fb5f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-25 10:52 UTC — commit `a400e8f`

- feat(billing): edit next due inline and in bulk on renewal ops


### 2026-06-25 10:52 UTC — pre-push (`main` → origin) @ `a400e8f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-25 11:02 UTC — commit `2cdfa7e`

- feat(billing): edit billing term inline and in bulk on renewal ops


### 2026-06-25 11:02 UTC — pre-push (`main` → origin) @ `2cdfa7e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-29 16:24 UTC — commit `2a8b69b`

- feat(admin): add Quick quote PDF generator when Invoiless is unavailable


### 2026-06-29 16:25 UTC — pre-push (`main` → origin) @ `2a8b69b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-29 16:37 UTC — commit `087316c`

- feat(admin): email quick quotes with preview and fix PDF generation hang


### 2026-06-29 16:37 UTC — pre-push (`main` → origin) @ `087316c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-29 16:38 UTC — pre-push (`main` → origin) @ `087316c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-29 16:49 UTC — commit `7247c5d`

- feat(admin): add Cc and Bcc to quote email with default Bcc for Dane


### 2026-06-29 16:49 UTC — pre-push (`main` → origin) @ `7247c5d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-29 22:36 UTC — commit `9e6b209`

- feat(billing): native billing Phase 0 schema and services


### 2026-06-29 22:42 UTC — commit `a6029be`

- feat(billing): native billing Phase 1 persisted quotes


### 2026-06-29 22:42 UTC — commit `0c20215`

- fix(billing): add persisted quote PDF download route


### 2026-06-30 09:03 UTC — pre-push (`main` → origin) @ `0c20215`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 09:10 UTC — commit `d93a32f`

- feat(billing): native billing Phase 2 TL invoices


### 2026-06-30 09:10 UTC — pre-push (`main` → origin) @ `d93a32f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 09:29 UTC — commit `57ca69c`

- docs: sync project context log from git hooks


### 2026-06-30 09:29 UTC — pre-push (`main` → origin) @ `57ca69c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 09:53 UTC — commit `0860430`

- feat(billing): native billing Phase 3 recurring invoices


### 2026-06-30 09:54 UTC — pre-push (`main` → origin) @ `0860430`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 09:57 UTC — commit `3cb0755`

- feat(billing): native billing Phase 4 Stripe AR mirror


### 2026-06-30 09:57 UTC — pre-push (`main` → origin) @ `3cb0755`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 09:59 UTC — commit `310bd2f`

- docs: sync project context log from git hooks


### 2026-06-30 09:59 UTC — pre-push (`main` → origin) @ `310bd2f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 10:10 UTC — commit `491325a`

- feat(billing): native billing Phase 5 expenses register


### 2026-06-30 10:10 UTC — pre-push (`main` → origin) @ `491325a`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 10:11 UTC — commit `b144c02`

- docs: sync project context log from git hooks


### 2026-06-30 10:12 UTC — pre-push (`main` → origin) @ `b144c02`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 10:14 UTC — commit `b363f56`

- feat(billing): native billing Phase 6 reporting


### 2026-06-30 10:14 UTC — pre-push (`main` → origin) @ `b363f56`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 23:33 UTC — commit `df01876`

- feat(ops): add service pause and resume for offline devices


### 2026-06-30 23:33 UTC — pre-push (`main` → origin) @ `df01876`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 23:34 UTC — commit `bc497cd`

- fix(billing): add allowOnlinePayment to Invoice schema


### 2026-06-30 23:34 UTC — pre-push (`main` → origin) @ `bc497cd`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 23:35 UTC — commit `2eec817`

- docs: sync project context log from git hooks


### 2026-06-30 23:35 UTC — pre-push (`main` → origin) @ `2eec817`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 23:36 UTC — commit `f551aeb`

- feat(admin): add copy button on invoice customer pay link


### 2026-06-30 23:36 UTC — pre-push (`main` → origin) @ `f551aeb`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 23:40 UTC — commit `86c77bd`

- feat(billing): notify on Stripe payment declines


### 2026-06-30 23:40 UTC — pre-push (`main` → origin) @ `86c77bd`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 23:46 UTC — commit `90bf7a8`

- fix(admin): prioritize payment declines in dashboard attention


### 2026-06-30 23:46 UTC — pre-push (`main` → origin) @ `90bf7a8`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 23:51 UTC — commit `65e0690`

- fix(admin): stop duplicate draft invoices on save changes


### 2026-06-30 23:52 UTC — pre-push (`main` → origin) @ `65e0690`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 23:53 UTC — commit `041a105`

- feat(settings): add portal timezone and location settings


### 2026-06-30 23:53 UTC — pre-push (`main` → origin) @ `041a105`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-01 00:00 UTC — commit `8621f25`

- feat(billing): schedule native invoice emails for a later date


### 2026-07-01 00:00 UTC — pre-push (`main` → origin) @ `8621f25`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-01 00:34 UTC — commit `f8c4d10`

- fix(ops): show Paused status and pause controls on customer views


### 2026-07-01 00:34 UTC — pre-push (`main` → origin) @ `f8c4d10`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-01 01:39 UTC — commit `b13c2b8`

- fix(pay): stack invoice line items on mobile pay page


### 2026-07-01 01:39 UTC — pre-push (`main` → origin) @ `b13c2b8`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-01 11:56 UTC — commit `0e22e4c`

- feat(billing): show decline follow-up status on customer billing


### 2026-07-01 11:56 UTC — pre-push (`main` → origin) @ `0e22e4c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-01 11:59 UTC — commit `5c8221a`

- feat(admin): show email status on payment decline dashboard rows


### 2026-07-01 11:59 UTC — pre-push (`main` → origin) @ `5c8221a`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-01 12:00 UTC — commit `f064381`

- feat(admin): show decline follow-up on TL invoice detail


### 2026-07-01 12:00 UTC — pre-push (`main` → origin) @ `f064381`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-01 12:06 UTC — commit `6a98eca`

- feat(admin): rich activity log for payment declines


### 2026-07-01 12:06 UTC — pre-push (`main` → origin) @ `6a98eca`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-01 15:07 UTC — commit `106537e`

- feat(billing): add resend decline follow-up email on billing


### 2026-07-01 15:07 UTC — pre-push (`main` → origin) @ `106537e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-01 15:19 UTC — commit `e9af99d`

- feat(admin): color-code invoice status badges


### 2026-07-01 15:19 UTC — pre-push (`main` → origin) @ `e9af99d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-03 00:07 UTC — commit `15f3f8b`

- feat(billing): add flat document-level discount on TL invoices


### 2026-07-03 00:08 UTC — pre-push (`main` → origin) @ `15f3f8b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-09 10:45 UTC — commit `00c4cd6`

- feat(billing): add decline follow-up email preview on customer billing


### 2026-07-09 10:45 UTC — pre-push (`main` → origin) @ `00c4cd6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-09 11:03 UTC — pre-push (`main` → origin) @ `00c4cd6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-09 11:04 UTC — commit `70085fb`

- fix(billing): use friendly decline email labels for subscriptions


### 2026-07-09 11:04 UTC — pre-push (`main` → origin) @ `70085fb`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-09 12:58 UTC — commit `685eb8e`

- feat(billing): send payment-decline notices over WhatsApp


### 2026-07-09 12:58 UTC — pre-push (`main` → origin) @ `685eb8e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-10 11:21 UTC — commit `3fbbba6`

- feat(admin): add Message templates catalog and quick email send


### 2026-07-10 11:22 UTC — pre-push (`main` → origin) @ `3fbbba6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-10 11:24 UTC — commit `8c58de9`

- feat(admin): add WhatsApp template and SMS quick-send on Message templates


### 2026-07-10 11:25 UTC — pre-push (`main` → origin) @ `8c58de9`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-10 11:31 UTC — commit `9271970`

- feat(comms): inbound WhatsApp threads and free-form replies in 24h window


### 2026-07-10 11:31 UTC — pre-push (`main` → origin) @ `9271970`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-10 11:43 UTC — commit `1188722`

- feat(billing): per-customer payment reminders preference (manual on, Stripe off)


### 2026-07-10 11:43 UTC — pre-push (`main` → origin) @ `1188722`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-12 13:01 UTC — commit `b55e2bc`

- feat(billing): add Stripe sync placeholder on customer status strip


### 2026-07-12 13:01 UTC — pre-push (`main` → origin) @ `b55e2bc`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-12 13:38 UTC — commit `ce61d5b`

- feat(billing): redesign customer Billing tab to match sync UX mockup


### 2026-07-12 13:38 UTC — pre-push (`main` → origin) @ `ce61d5b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-12 14:10 UTC — commit `fc59fe8`

- feat(billing): unify Payment & plan modal; fix login submit


### 2026-07-12 14:10 UTC — pre-push (`main` → origin) @ `fc59fe8`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-12 14:21 UTC — commit `f778e5d`

- feat(billing): open Billing settings in a hard-dismiss modal


### 2026-07-12 14:21 UTC — pre-push (`main` → origin) @ `f778e5d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-12 14:31 UTC — commit `363a8f8`

- feat(billing): open Device renewals in a hard-dismiss modal


### 2026-07-12 14:31 UTC — pre-push (`main` → origin) @ `363a8f8`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-12 14:44 UTC — commit `6fbc1c3`

- feat(billing): sync TL vehicle count to Stripe quantity with explicit review


### 2026-07-12 14:44 UTC — pre-push (`main` → origin) @ `6fbc1c3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-12 14:45 UTC — commit `c3aca2b`

- fix(billing): keep All devices expanded in Device renewals modal


### 2026-07-12 14:45 UTC — pre-push (`main` → origin) @ `c3aca2b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-13 15:26 UTC — commit `cf40d7e`

- feat(devices): add Pickup, SUV, and Truck object types


### 2026-07-13 15:26 UTC — pre-push (`main` → origin) @ `cf40d7e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-13 15:45 UTC — commit `3b30d13`

- feat(customers): support multiple Traqcare portal users per customer


### 2026-07-13 15:45 UTC — pre-push (`main` → origin) @ `3b30d13`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-13 16:13 UTC — commit `08eb327`

- feat(customers): add portal password reveal and copy-login


### 2026-07-13 16:14 UTC — pre-push (`main` → origin) @ `08eb327`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-14 09:34 UTC — commit `8fd7974`

- fix(billing): stop treating failed Stripe renewals as TL invoices


### 2026-07-14 09:34 UTC — pre-push (`main` → origin) @ `8fd7974`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-14 09:43 UTC — commit `5babc19`

- feat(admin): add Payment issues KPI on operations overview


### 2026-07-14 09:43 UTC — commit `fe2375e`

- docs: sync project context log from git hooks


### 2026-07-14 09:43 UTC — pre-push (`main` → origin) @ `fe2375e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-14 09:44 UTC — commit `6e96af6`

- docs: record push entry in project context log


### 2026-07-14 09:44 UTC — pre-push (`main` → origin) @ `6e96af6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-15 10:13 UTC — commit `0ec63e3`

- feat(billing): verify checkout send with channel status and logs


### 2026-07-15 10:13 UTC — pre-push (`main` → origin) @ `0ec63e3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-15 10:14 UTC — commit `e8998f2`

- docs: record checkout send verification in project context log


### 2026-07-15 10:14 UTC — pre-push (`main` → origin) @ `e8998f2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-15 10:22 UTC — commit `91c1c2b`

- fix(billing): show saved plan term in Payment & plan modal


### 2026-07-15 10:22 UTC — pre-push (`main` → origin) @ `91c1c2b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-15 10:23 UTC — commit `9838da7`

- docs: record saved plan term fix in project context log


### 2026-07-15 10:23 UTC — pre-push (`main` → origin) @ `9838da7`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-15 10:23 UTC — commit `11f7835`

- docs: sync project context log from git hooks


### 2026-07-15 10:23 UTC — pre-push (`main` → origin) @ `11f7835`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-15 10:35 UTC — commit `5ab1cf6`

- Clarify checkout payment-link auto-charge wording for email and WhatsApp.


### 2026-07-15 10:35 UTC — pre-push (`main` → origin) @ `5ab1cf6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-15 10:35 UTC — commit `4f03dd9`

- docs: sync project context log from git hooks


### 2026-07-15 10:35 UTC — pre-push (`main` → origin) @ `4f03dd9`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-15 10:35 UTC — commit `19ac172`

- docs: record push entry in project context log


### 2026-07-15 10:35 UTC — pre-push (`main` → origin) @ `19ac172`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-15 10:59 UTC — commit `960ea3c`

- Align WhatsApp checkout preview with approved Twilio payment-link templates.


### 2026-07-15 10:59 UTC — pre-push (`main` → origin) @ `960ea3c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-15 10:59 UTC — commit `59c04fe`

- docs: sync project context log from git hooks


### 2026-07-15 10:59 UTC — pre-push (`main` → origin) @ `59c04fe`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-16 09:10 UTC — commit `351535c`

- billing: keep Stripe checkout links stable via /pay/go/{token}


### 2026-07-16 09:10 UTC — pre-push (`main` → origin) @ `351535c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

### 2026-07-16 — push (`main` → origin) @ `351535c`

- git push `main` → `origin` succeeded.


### 2026-07-16 09:11 UTC — commit `7f84c40`

- docs: record stable checkout push in project context log


### 2026-07-16 09:11 UTC — pre-push (`main` → origin) @ `7f84c40`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-16 09:30 UTC — commit `c2bf243`

- billing: bcc checkout emails to provider


### 2026-07-16 09:30 UTC — pre-push (`main` → origin) @ `c2bf243`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-16 09:37 UTC — commit `9e16c91`

- Add multi-invoice outstanding reminder on customer billing.


### 2026-07-16 09:38 UTC — pre-push (`main` → origin) @ `9e16c91`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-16 — push (`main` → origin) @ `9e16c91`

- git push `main` → `origin` succeeded.


### 2026-07-16 09:39 UTC — commit `8286d76`

- docs: sync project context log from git hooks


### 2026-07-16 09:39 UTC — pre-push (`main` → origin) @ `8286d76`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-16 09:51 UTC — commit `66e30b2`

- Combine payment reminders into one section with modals.


### 2026-07-16 09:51 UTC — pre-push (`main` → origin) @ `66e30b2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-16 — push (`main` → origin) @ `66e30b2`

- git push `main` → `origin` succeeded.


### 2026-07-16 09:51 UTC — commit `3930594`

- docs: sync project context log from git hooks


### 2026-07-16 09:51 UTC — pre-push (`main` → origin) @ `3930594`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-29 — recovery from previous PC (stash `wip-unrelated`)

- Restored uncommitted logo assets, mockups, and scripts from `stash@{0}` untracked tree.
- Appended missing June 30 context-log entries that were stashed and never committed (gap after `b363f56`). Chronological originals below for the append-only log.

### 2026-06-30 10:16 UTC — commit `abbc016`

- docs: sync project context log from git hooks


### 2026-06-30 10:16 UTC — pre-push (`main` → origin) @ `abbc016`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 10:20 UTC — commit `4c7da80`

- feat(admin): group sidebar nav into Sales, Billing, Fleet sections


### 2026-06-30 10:20 UTC — pre-push (`main` → origin) @ `4c7da80`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 10:29 UTC — commit `a9c53a0`

- feat(billing): native billing Phase 7 Invoiless cutover


### 2026-06-30 10:29 UTC — pre-push (`main` → origin) @ `a9c53a0`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 10:40 UTC — commit `8571f4f`

- feat(billing): add subscription health dashboard with effective MRR


### 2026-06-30 10:40 UTC — pre-push (`main` → origin) @ `8571f4f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 15:28 UTC — commit `b25f8ad`

- fix(billing): compress header logos before PDF embed to avoid 100MB+ quote files


### 2026-06-30 15:28 UTC — pre-push (`main` → origin) @ `b25f8ad`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 15:38 UTC — commit `2c89427`

- feat(admin): add Mark as sent for quotes without emailing


### 2026-06-30 15:38 UTC — pre-push (`main` → origin) @ `2c89427`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 23:21 UTC — commit `24f25ce`

- feat(admin): add Mark as sent for invoices without emailing


### 2026-06-30 23:21 UTC — pre-push (`main` → origin) @ `24f25ce`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 23:32 UTC — commit `36bf8a8`

- feat(ops): add service pause and resume for offline devices


### 2026-06-30 23:32 UTC — pre-push (`main` → origin) @ `36bf8a8`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 23:32 UTC — commit `2aeba0e`

- feat(ops): add service pause and resume for offline devices


### 2026-06-30 23:33 UTC — pre-push (`main` → origin) @ `2aeba0e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-06-30 23:33 UTC — commit `95b3d01`

- feat(billing): optional online card pay on native invoice pay links


### 2026-07-29 20:56 UTC — commit `ba85915`

- Recover uncommitted work from previous PC


### 2026-07-29 20:57 UTC — commit `ee021e9`

- docs: sync project context log from git hooks


### 2026-07-29 20:58 UTC — pre-push (`recovery/recovered-pc-2026-07-29` → origin) @ `ee021e9`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-29 20:58 UTC — commit `6bc8a05`

- docs: sync project context log from git hooks


### 2026-07-29 20:58 UTC — pre-push (`recovery/recovered-pc-2026-07-29` → origin) @ `6bc8a05`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-29 21:01 UTC — commit `6e2e594`

- docs: sync project context log from git hooks


### 2026-07-30 10:03 UTC — commit `309c38f`

- docs: sync project context log from git hooks


### 2026-07-30 10:03 UTC — pre-push (`main` → origin) @ `309c38f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-07-30 10:03 UTC — commit `fd38378`

- docs: sync project context log from git hooks


### 2026-07-30 10:03 UTC — pre-push (`main` → origin) @ `fd38378`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-08-04 23:33 UTC — commit `b007461`

- Add payment date field when recording invoice payments.


### 2026-08-04 23:34 UTC — pre-push (`main` → origin) @ `b007461`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-08-04 23:34 UTC — commit `dc6e329`

- docs: sync project context log from git hooks


### 2026-08-04 23:34 UTC — pre-push (`main` → origin) @ `dc6e329`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-08-10 11:03 UTC — commit `d79dee4`

- Scope Stripe sync and renewals to matching plan terms.


### 2026-08-10 11:03 UTC — commit `c7dced3`

- docs: sync project context log from git hooks


### 2026-08-10 11:03 UTC — pre-push (`main` → origin) @ `c7dced3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-08-10 11:04 UTC — commit `2559ad5`

- docs: sync project context log from git hooks


### 2026-08-10 11:04 UTC — pre-push (`main` → origin) @ `2559ad5`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-08-15 13:01 UTC — commit `a8fee61`

- Add invoice archive so churned overdue rows can be hidden from AR.
- Agent notes: `Invoice.archivedAt` + reversible archive/restore on TL invoice detail; default list, AR aging, dashboard overdue counts, and reminders exclude archived rows. Stripe mirrors stay unchanged in Stripe.


### 2026-08-15 13:01 UTC — pre-push (`main` → origin) @ `a8fee61`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-08-17 10:23 UTC — commit `1fc2c21`

- Advance device due dates when Stripe invoices are paid.
- Agent notes: Basil-aware Stripe invoice subscription id; resolve TL customer via subscription/billing account; auto-advance device next-due before PDF/Invoiless; retry webhooks after handler failure; catch-up on `customer.subscription.updated` when devices are still overdue; Device renewals **Apply latest Stripe payment**.


### 2026-08-17 10:24 UTC — commit `73b640f`

- docs: sync project context log from git hooks


### 2026-08-17 10:24 UTC — pre-push (`main` → origin) @ `73b640f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-08-17 10:25 UTC — commit `87e6aff`

- docs: sync project context log from git hooks


### 2026-08-17 10:25 UTC — pre-push (`main` → origin) @ `87e6aff`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-08-25 22:30 UTC — commit `ffde50b`

- feat(admin): add customer account statements with PDF export


### 2026-08-25 22:30 UTC — pre-push (`main` → origin) @ `ffde50b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-08-25 22:32 UTC — commit `2d85a8c`

- Show an active-services total on the customers list, with paused counted separately.


### 2026-08-25 22:32 UTC — pre-push (`main` → origin) @ `2d85a8c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-09-04 22:19 UTC — commit `9b91d04`

- Pull missed Stripe invoices and retry paid receipt emails.
- Agent notes: Billing **Sync from Stripe**; daily cron backfill of recent paid Stripe invoices plus pending TL PDF/receipt email; duplicate `invoice.paid` still fulfills receipts; `payment_intent.succeeded` fallback; renewal catch-up lists the latest paid invoice from Stripe instead of a stale mirrored row.


### 2026-09-04 22:19 UTC — commit `d55a562`

- docs: sync project context log from git hooks


### 2026-09-04 22:19 UTC — pre-push (`main` → origin) @ `d55a562`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-09-04 22:29 UTC — commit `a9be653`

- Show the billed cycle on Stripe invoices, not proration span.
- Agent notes: Ignore Stripe proration / unused-time lines when storing `BillingInvoice` period; load line items if the invoice payload omitted them.


### 2026-09-04 22:29 UTC — commit `4fbac5f`

- docs: sync project context log from git hooks


### 2026-09-04 22:29 UTC — commit `13a926d`

- docs: sync project context log from git hooks


### 2026-09-04 22:29 UTC — pre-push (`main` → origin) @ `13a926d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-09-04 22:30 UTC — commit `dad1ac2`

- docs: sync project context log from git hooks


### 2026-09-04 22:30 UTC — pre-push (`main` → origin) @ `dad1ac2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-09-04 22:30 UTC — commit `d5b72de`

- docs: sync project context log from git hooks


### 2026-09-04 22:30 UTC — pre-push (`main` → origin) @ `d5b72de`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-09-05 18:02 UTC — commit `5fe22d4`

- Let staff choose who pays Stripe processing on new Checkout links.
- Agent notes: Payment & plan **Who pays card processing?** — customer pays (default, listed + Stripe fees) or Track Lucia absorbs (listed rate only). Saved on `Customer.stripeFeePassthrough`; Checkout, email, WhatsApp, and send preview follow the choice. Migration `20260905120000_customer_stripe_fee_passthrough`.


### 2026-09-05 18:02 UTC — commit `2e00684`

- docs: sync project context log from git hooks


### 2026-09-05 18:02 UTC — pre-push (`main` → origin) @ `2e00684`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-09-05 18:02 UTC — commit `4290b1f`

- docs: sync project context log from git hooks


### 2026-09-05 18:02 UTC — pre-push (`main` → origin) @ `4290b1f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-09-05 18:17 UTC — commit `de78359`

- Stop auto-emailing historical paid invoices on Stripe sync.
- Agent notes: Daily cron (~04:20 UTC) and **Sync from Stripe** were emailing any paid Stripe invoice with a blank `receiptEmailedAt` (whole history). Auto-email is now only payments in the last 7 days. Sync can still generate PDFs for older paid invoices. Manual **Email** on the row still sends. Stripe `paidAt` no longer falls back to “now”.


### 2026-09-05 18:17 UTC — commit `361e85f`

- docs: sync project context log from git hooks


### 2026-09-05 18:17 UTC — pre-push (`main` → origin) @ `361e85f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-09-12 09:50 UTC — commit `e9cd8a4`

- Add a public feedback form and an admin inbox for reviewing shareable quotes.
- **Agent notes:** Public `/feedback` (Track Lucia logo, required message + 1–5 stars that fill left-to-right, optional name/contact, share checkbox). Admin `/admin/feedback` under Communications: New/Featured/Private/All, copy public link, copy quote/caption only when `sharePermission` is true. Prisma `FeedbackSubmission` + migration `20260912120000_feedback_submissions`.


### 2026-09-12 09:50 UTC — pre-push (`main` → origin) @ `e9cd8a4`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-09-12 09:50 UTC — commit `9cbcaf7`

- docs: sync project context log from git hooks


### 2026-09-12 09:50 UTC — pre-push (`main` → origin) @ `9cbcaf7`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-09-21 11:56 UTC — commit `dc50f84`

- docs: sync project context log from git hooks


### 2026-09-21 11:56 UTC — commit `778de12`

- docs: sync project context log from git hooks


### 2026-09-21 11:56 UTC — pre-push (`main` → origin) @ `778de12`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-09-24 11:47 UTC — commit `5c044b4`

- docs: sync project context log from git hooks


### 2026-09-24 11:47 UTC — pre-push (`main` → origin) @ `5c044b4`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-09-24 21:59 UTC — commit `7a967c7`

- Add copy-paste setup commands on device models so staff can provision units from Manage device.
- **Agent notes:** `DeviceModelSetupCommand` on each model; edit/reorder on Device models → Edit; copy list on Manage device. `{imei}` / `{serial}` / `{msisdn}` fill from the unit; `{apn}` stays until replaced. Migration `20260924190000_device_model_setup_commands` seeds the H8 sequence (1nce APN plus a test-SIM placeholder).


### 2026-09-24 22:00 UTC — pre-push (`main` → origin) @ `7a967c7`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-09-24 22:16 UTC — commit `ef39021`

- Add tabs on Manage device and Settings so staff can work one section at a time.


### 2026-09-24 22:16 UTC — commit `3cbf53c`

- docs: sync project context log from git hooks


### 2026-09-24 22:16 UTC — pre-push (`main` → origin) @ `3cbf53c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-09-24 22:17 UTC — commit `5807ef4`

- docs: sync project context log from git hooks


### 2026-09-24 22:17 UTC — pre-push (`main` → origin) @ `5807ef4`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-09-25 10:12 UTC — commit `81f1701`

- Add tabs on Edit customer so profile, GPS, portal, and archive are separate jobs.


### 2026-09-25 10:12 UTC — commit `3f41fac`

- docs: sync project context log from git hooks


### 2026-09-25 10:12 UTC — pre-push (`main` → origin) @ `3f41fac`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-09-25 11:12 UTC — commit `a6bec52`

- docs: sync project context log from git hooks


### 2026-09-25 11:12 UTC — pre-push (`main` → origin) @ `a6bec52`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-09-25 11:15 UTC — commit `f5b6458`

- Fix missing try around customer update so production build can parse.


### 2026-10-14 14:35 UTC — commit `355a00f`

- feat: improve customer workspace phase 1


### 2026-10-14 14:35 UTC — commit `23987aa`

- docs: sync project context log


### 2026-10-14 14:35 UTC — pre-push (`main` → origin) @ `23987aa`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).



### 2026-10-14 — Payables foundation

- Added vendor bills and bill payments with draft, open, partial, paid, overdue, and void lifecycle states.
- Added bill creation/editing, payment recording, voiding, searchable bill queues, and responsive payment history.
- Added Purchases navigation for Payables and Bills, plus AP aging buckets and vendor balance reporting.
- Added Prisma migration `20261014190000_vendor_bills`.


### 2026-10-14 14:40 UTC — commit `cdb3857`

- feat: improve customer workspace phase 2


### 2026-10-14 14:40 UTC — commit `3ad0c90`

- docs: sync project context log


### 2026-10-14 14:40 UTC — pre-push (`main` → origin) @ `3ad0c90`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 14:41 UTC — commit `b8cb2a6`

- docs: sync project context log


### 2026-10-14 14:42 UTC — pre-push (`main` → origin) @ `b8cb2a6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 14:53 UTC — commit `c3127f7`

- feat: improve commercial work queues


### 2026-10-14 14:53 UTC — commit `9cc46a2`

- docs: sync project context log


### 2026-10-14 14:53 UTC — pre-push (`main` → origin) @ `9cc46a2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 14:57 UTC — commit `f617644`

- feat: add vendor foundation


### 2026-10-14 14:57 UTC — commit `038153e`

- docs: sync project context log


### 2026-10-14 14:57 UTC — pre-push (`main` → origin) @ `038153e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 14:58 UTC — commit `f7c645e`

- docs: sync project context log


### 2026-10-14 14:58 UTC — pre-push (`main` → origin) @ `f7c645e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

### 2026-10-14 15:03 UTC — commit `81d95cd`

- feat: add vendor payables foundation


### 2026-10-14 15:03 UTC — pre-push (`main` → origin) @ `81d95cd`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:03 UTC — commit `8b1c1b2`

- docs: sync project context log


### 2026-10-14 15:03 UTC — pre-push (`main` → origin) @ `8b1c1b2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:03 UTC — commit `18742ab`

- docs: sync project context log


### 2026-10-14 15:03 UTC — pre-push (`main` → origin) @ `18742ab`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

### 2026-10-14 15:05 UTC — commit `ddd9a02`

- feat: improve expense work queue filters


### 2026-10-14 15:05 UTC — pre-push (`main` → origin) @ `ddd9a02`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:09 UTC — commit `44d05ac`

- feat: refresh invoice creation workspace


### 2026-10-14 15:09 UTC — pre-push (`main` → origin) @ `44d05ac`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:09 UTC — commit `2ccf7f8`

- docs: sync project context log


### 2026-10-14 15:09 UTC — pre-push (`main` → origin) @ `2ccf7f8`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:09 UTC — commit `e1965c6`

- docs: sync project context log


### 2026-10-14 15:09 UTC — pre-push (`main` → origin) @ `e1965c6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:11 UTC — commit `2835b77`

- feat: unify commercial create workspaces


### 2026-10-14 15:11 UTC — pre-push (`main` → origin) @ `2835b77`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:11 UTC — commit `fddb513`

- docs: sync project context log


### 2026-10-14 15:11 UTC — pre-push (`main` → origin) @ `fddb513`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:27 UTC — commit `0ae558f`

- feat: improve bill queue and payments


### 2026-10-14 15:27 UTC — pre-push (`main` → origin) @ `0ae558f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:27 UTC — commit `5600b96`

- docs: sync project context log


### 2026-10-14 15:27 UTC — pre-push (`main` → origin) @ `5600b96`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:34 UTC — commit `bd12ecb`

- feat: align quote composer with invoices


### 2026-10-14 15:34 UTC — pre-push (`main` → origin) @ `bd12ecb`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:34 UTC — commit `d051f96`

- docs: sync project context log


### 2026-10-14 15:34 UTC — pre-push (`main` → origin) @ `d051f96`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:37 UTC — commit `75cc511`

- feat: align recurring invoice composer


### 2026-10-14 15:37 UTC — pre-push (`main` → origin) @ `75cc511`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:37 UTC — commit `59997ff`

- docs: sync project context log


### 2026-10-14 15:37 UTC — pre-push (`main` → origin) @ `59997ff`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:42 UTC — commit `21679fe`

- feat: unify purchases workspace


### 2026-10-14 15:42 UTC — pre-push (`main` → origin) @ `21679fe`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:42 UTC — commit `7c2aad4`

- docs: sync project context log


### 2026-10-14 15:42 UTC — pre-push (`main` → origin) @ `7c2aad4`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:48 UTC — commit `d55b4cb`

- feat: add subscription hub


### 2026-10-14 15:48 UTC — pre-push (`main` → origin) @ `d55b4cb`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:48 UTC — commit `0f1c6c8`

- docs: sync project context log


### 2026-10-14 15:48 UTC — pre-push (`main` → origin) @ `0f1c6c8`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:51 UTC — commit `700aa53`

- feat: add unified subscription composer


### 2026-10-14 15:51 UTC — pre-push (`main` → origin) @ `700aa53`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:51 UTC — commit `77a80f4`

- docs: sync project context log


### 2026-10-14 15:51 UTC — pre-push (`main` → origin) @ `77a80f4`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:52 UTC — commit `65a02ac`

- docs: sync project context log


### 2026-10-14 15:52 UTC — pre-push (`main` → origin) @ `65a02ac`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:55 UTC — commit `8e609a7`

- feat: add subscription lifecycle workspace


### 2026-10-14 15:55 UTC — pre-push (`main` → origin) @ `8e609a7`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:55 UTC — commit `9e6f4da`

- docs: sync project context log


### 2026-10-14 15:55 UTC — pre-push (`main` → origin) @ `9e6f4da`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:57 UTC — commit `99e6f21`

- feat: add subscription attention queue


### 2026-10-14 15:57 UTC — pre-push (`main` → origin) @ `99e6f21`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:57 UTC — commit `deefac7`

- docs: sync project context log


### 2026-10-14 15:57 UTC — pre-push (`main` → origin) @ `deefac7`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 15:57 UTC — commit `e8cbef3`

- docs: sync project context log


### 2026-10-14 15:57 UTC — pre-push (`main` → origin) @ `e8cbef3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 16:05 UTC — commit `f9654f6`

- fix: group subscriptions by customer


### 2026-10-14 16:05 UTC — pre-push (`main` → origin) @ `f9654f6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 16:05 UTC — commit `274aeea`

- docs: sync project context log


### 2026-10-14 16:05 UTC — pre-push (`main` → origin) @ `274aeea`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 16:16 UTC — commit `04803e1`

- feat: surface customers needing subscription setup


### 2026-10-14 16:16 UTC — pre-push (`main` → origin) @ `04803e1`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 16:16 UTC — commit `cd2a4dd`

- docs: sync project context log


### 2026-10-14 16:16 UTC — pre-push (`main` → origin) @ `cd2a4dd`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-14 22:40 UTC — commit `9010ae5`

- feat: harden recurring and Stripe billing operations


### 2026-10-14 22:41 UTC — pre-push (`main` → origin) @ `9010ae5`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-15 03:39 UTC — commit `7d5b594`

- feat: add canonical subscription data foundation


### 2026-10-15 03:39 UTC — pre-push (`main` → origin) @ `7d5b594`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-15 03:43 UTC — commit `2ea2e42`

- ci: run PostgreSQL foundation validation


### 2026-10-15 03:43 UTC — pre-push (`validation/postgres-foundation` → origin) @ `2ea2e42`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-15 03:45 UTC — commit `80dc3fb`

- ci: use Node 24 for validation tests


### 2026-10-15 03:45 UTC — pre-push (`validation/postgres-foundation` → origin) @ `80dc3fb`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-15 03:47 UTC — commit `d146b03`

- test: recognize PostgreSQL exclusion violations


### 2026-10-15 03:47 UTC — pre-push (`validation/postgres-foundation` → origin) @ `d146b03`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-15 12:54 UTC — commit `f7cc78c`

- feat: add canonical subscription application service


### 2026-10-15 12:55 UTC — pre-push (`validation/postgres-foundation` → origin) @ `f7cc78c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-15 14:36 UTC — commit `9ba64e6`

- feat: add canonical subscription migration tooling


### 2026-10-15 14:36 UTC — commit `e9daf0d`

- feat: add canonical subscription migration tooling


### 2026-10-15 14:36 UTC — pre-push (`validation/postgres-foundation` → origin) @ `e9daf0d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-15 14:39 UTC — commit `be7fb8c`

- fix: retry postgres serialization conflicts


### 2026-10-15 14:39 UTC — pre-push (`validation/postgres-foundation` → origin) @ `be7fb8c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-15 14:40 UTC — commit `8cf79d8`

- fix: retry postgres serialization conflicts


### 2026-10-15 20:06 UTC — commit `fa24c8f`

- test: protect migrated provider history


### 2026-10-15 20:06 UTC — commit `5270884`

- test: protect migrated provider history


### 2026-10-15 20:06 UTC — pre-push (`validation/postgres-foundation` → origin) @ `5270884`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-15 20:48 UTC — commit `a37433d`

- feat: integrate canonical native billing


### 2026-10-15 20:48 UTC — commit `cdd29c3`

- feat: integrate canonical native billing


### 2026-10-15 20:49 UTC — pre-push (`validation/postgres-foundation` → origin) @ `cdd29c3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-15 21:14 UTC — commit `20de8a2`

- feat: add canonical subscription management UI


### 2026-10-15 21:14 UTC — pre-push (`feature/ui-1-canonical-subscription-management` → origin) @ `20de8a2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-16 05:26 UTC — commit `ebbc262`

- feat: add annual proration adjustments


### 2026-10-16 05:27 UTC — commit `f43f7ce`

- feat: add annual proration adjustments


### 2026-10-16 05:27 UTC — pre-push (`validation/postgres-foundation` → origin) @ `f43f7ce`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-16 05:48 UTC — commit `1bfebd1`

- feat(billing): add canonical Stripe shadow planning


### 2026-10-16 05:49 UTC — commit `1ea8a43`

- feat: add canonical subscription management UI


### 2026-10-16 05:49 UTC — commit `b3b5f93`

- feat(billing): add canonical Stripe shadow planning


### 2026-10-16 05:49 UTC — pre-push (`validation/postgres-foundation` → origin) @ `b3b5f93`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-16 10:18 UTC — commit `844790b`

- feat(billing): add controlled canonical Stripe execution


### 2026-10-16 10:33 UTC — commit `e81675c`

- fix(billing): retry wrapped serialization conflicts


### 2026-10-16 10:33 UTC — commit `6337c00`

- fix(billing): back off canonical Stripe retries


### 2026-10-16 10:33 UTC — commit `7ca63bb`

- fix(billing): serialize canonical provider claims


### 2026-10-16 10:33 UTC — commit `53a6801`

- test(billing): model atomic provider idempotency


### 2026-10-16 10:33 UTC — commit `f3e413e`

- test(billing): assert durable activation reuse


### 2026-10-16 10:18 UTC — commit `acc60a2`

- feat(billing): add controlled canonical Stripe execution


### 2026-10-16 10:18 UTC — pre-push (`validation/postgres-foundation` → origin) @ `acc60a2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-16 10:20 UTC — commit `a0050fe`

- fix(billing): retry wrapped serialization conflicts


### 2026-10-16 10:20 UTC — pre-push (`validation/postgres-foundation` → origin) @ `a0050fe`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-16 10:22 UTC — commit `39005c7`

- fix(billing): back off canonical Stripe retries


### 2026-10-16 10:22 UTC — pre-push (`validation/postgres-foundation` → origin) @ `39005c7`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-16 10:25 UTC — commit `94527b2`

- fix(billing): serialize canonical provider claims


### 2026-10-16 10:25 UTC — pre-push (`validation/postgres-foundation` → origin) @ `94527b2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-16 10:27 UTC — commit `0a533f9`

- test(billing): model atomic provider idempotency


### 2026-10-16 10:27 UTC — pre-push (`validation/postgres-foundation` → origin) @ `0a533f9`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-16 10:30 UTC — commit `8a63f68`

- test(billing): assert durable activation reuse


### 2026-10-16 10:30 UTC — pre-push (`validation/postgres-foundation` → origin) @ `8a63f68`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

### 2026-10-16 11:18 UTC — commit `b54874c`

- feat(ui): add canonical subscription administration


### 2026-10-16 11:18 UTC — commit `0ea692d`

- feat(ui): add canonical subscription administration


### 2026-10-16 11:18 UTC — pre-push (`validation/postgres-foundation` → origin) @ `0ea692d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-16 11:40 UTC — commit `57d0f89`

- feat(ui): prepare canonical subscription production preview


### 2026-10-16 11:41 UTC — commit `529b979`

- feat(ui): prepare canonical subscription production preview


### 2026-10-16 11:41 UTC — pre-push (`validation/postgres-foundation` → origin) @ `529b979`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-16 17:21 UTC — commit `5e329ad`

- fix(deploy): isolate preview database migrations


### 2026-10-16 17:22 UTC — pre-push (`main` → origin) @ `5e329ad`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-16 18:36 UTC — commit `5b822cb`

- feat(billing): add isolated Stripe test provider


### 2026-10-16 18:37 UTC — commit `31dd9e0`

- feat(billing): add isolated Stripe test provider


### 2026-10-16 18:38 UTC — pre-push (`validation/postgres-foundation` → origin) @ `31dd9e0`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-16 22:25 UTC — commit `4b32c9e`

- feat(billing): prepare controlled live Stripe canary


### 2026-10-16 22:25 UTC — commit `0a211b1`

- feat(billing): prepare controlled live Stripe canary


### 2026-10-16 22:25 UTC — pre-push (`validation/postgres-foundation` → origin) @ `0a211b1`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-16 22:28 UTC — commit `417d973`

- test(billing): enforce canary webhook isolation


### 2026-10-16 22:28 UTC — pre-push (`validation/postgres-foundation` → origin) @ `417d973`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-16 22:30 UTC — commit `b2d2d01`

- test(billing): enforce canary webhook isolation


### 2026-10-16 23:06 UTC — commit `d625535`

- docs(billing): prepare disabled live canary release


### 2026-10-16 23:06 UTC — commit `5aa1835`

- docs(billing): prepare disabled live canary release


### 2026-10-16 23:07 UTC — pre-push (`validation/postgres-foundation` → origin) @ `5aa1835`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-16 23:41 UTC — pre-push (`main` → origin) @ `b05dfa8`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 05:27 UTC — commit `1c56e4b`

- feat(billing): add first manual customer pilot workflow


### 2026-10-17 05:27 UTC — commit `0972457`

- feat(billing): add first manual customer pilot workflow


### 2026-10-17 05:28 UTC — pre-push (`validation/postgres-foundation` → origin) @ `0972457`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 08:21 UTC — commit `746e923`

- merge: align validation with production baseline


### 2026-10-17 08:21 UTC — commit `f8439e5`

- chore(validation): align release environment template


### 2026-10-17 08:21 UTC — pre-push (`validation/postgres-foundation` → origin) @ `f8439e5`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 08:33 UTC — commit `9dd7c3b`

- release: deploy disabled manual pilot infrastructure


### 2026-10-17 08:34 UTC — pre-push (`main` → origin) @ `9dd7c3b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 09:15 UTC — commit `1a72647`

- feat(billing): support established manual invoice pilots


### 2026-10-17 09:15 UTC — commit `ea0d555`

- feat(billing): support established manual invoice pilots


### 2026-10-17 09:15 UTC — pre-push (`validation/postgres-foundation` → origin) @ `ea0d555`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 09:19 UTC — commit `9d38d7a`

- fix(billing): require exact manual invoice service evidence


### 2026-10-17 09:19 UTC — commit `0221a01`

- fix(billing): require exact manual invoice service evidence


### 2026-10-17 09:19 UTC — pre-push (`validation/postgres-foundation` → origin) @ `9d38d7a`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 09:21 UTC — commit `c8a9a0d`

- test(billing): assert manual invoice evidence safeguards


### 2026-10-17 09:21 UTC — commit `23c5d32`

- test(billing): assert manual invoice evidence safeguards


### 2026-10-17 09:21 UTC — pre-push (`validation/postgres-foundation` → origin) @ `c8a9a0d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 09:44 UTC — pre-push (`main` → origin) @ `3fea30b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 10:07 UTC — commit `7eca464`

- fix(subscriptions): keep conflicting pilots reviewable


### 2026-10-17 10:07 UTC — commit `c06cdee`

- fix(subscriptions): keep conflicting pilots reviewable


### 2026-10-17 10:07 UTC — pre-push (`validation/postgres-foundation` → origin) @ `c06cdee`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 10:46 UTC — pre-push (`main` → origin) @ `00891ab`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 11:19 UTC — commit `6c2604c`

- feat(billing): add invoice notification delivery


### 2026-10-17 12:15 UTC — commit `98d2bbf`

- fix(billing): validate aggregate manual pilot invoices


### 2026-10-17 12:15 UTC — commit `224c9b6`

- fix(billing): validate aggregate manual pilot invoices


### 2026-10-17 12:15 UTC — pre-push (`validation/postgres-foundation` → origin) @ `224c9b6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 12:19 UTC — commit `b5110e5`

- fix(billing): normalize manual pilot renewal dates


### 2026-10-17 12:19 UTC — pre-push (`validation/postgres-foundation` → origin) @ `b5110e5`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 12:21 UTC — commit `ed59751`

- fix(billing): normalize manual invoice renewal dates


### 2026-10-17 12:21 UTC — pre-push (`validation/postgres-foundation` → origin) @ `ed59751`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 12:23 UTC — commit `13973c3`

- test(billing): cover aggregate service price mismatch


### 2026-10-17 12:23 UTC — pre-push (`validation/postgres-foundation` → origin) @ `13973c3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 12:27 UTC — commit `6120d30`

- test(stripe): refresh live canary adapter approval


### 2026-10-17 12:27 UTC — pre-push (`validation/postgres-foundation` → origin) @ `6120d30`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 12:29 UTC — commit `24e5507`

- fix(billing): validate aggregate manual pilot invoices


### 2026-10-17 12:29 UTC — commit `3bdc72d`

- fix(billing): normalize manual pilot renewal dates


### 2026-10-17 12:29 UTC — commit `e7ab040`

- fix(billing): normalize manual invoice renewal dates


### 2026-10-17 12:29 UTC — commit `5778c05`

- test(billing): cover aggregate service price mismatch


### 2026-10-17 12:29 UTC — commit `918de58`

- fix(billing): normalize manual pilot renewal dates


### 2026-10-17 12:29 UTC — commit `b0d6ca3`

- fix(billing): normalize manual invoice renewal dates


### 2026-10-17 12:29 UTC — commit `5a18a36`

- test(billing): cover aggregate service price mismatch


### 2026-10-17 12:29 UTC — commit `2c74b15`

- test(stripe): refresh live canary adapter approval


### 2026-10-17 12:52 UTC — commit `e19ce65`

- fix(billing): separate invoice issue and coverage dates


### 2026-10-17 12:52 UTC — commit `50be8ff`

- fix(billing): separate invoice issue and coverage dates


### 2026-10-17 12:52 UTC — pre-push (`validation/postgres-foundation` → origin) @ `50be8ff`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 15:12 UTC — commit `fadeb43`

- test(billing): expect explicit coverage confirmation


### 2026-10-17 15:12 UTC — pre-push (`validation/postgres-foundation` → origin) @ `fadeb43`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 15:14 UTC — commit `6e4caf4`

- test(billing): expect explicit coverage confirmation


### 2026-10-17 16:36 UTC — pre-push (`main` → origin) @ `6e4caf4`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 16:58 UTC — commit `9686b59`

- fix(billing): accept confirmed manual coverage boundaries


### 2026-10-17 16:58 UTC — pre-push (`main` → origin) @ `9686b59`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 20:29 UTC — commit `cc7e3f5`

- feat(subscriptions): add canonical customer onboarding


### 2026-10-17 21:57 UTC — pre-push (`main` → origin) @ `cc7e3f5`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 22:11 UTC — commit `7672818`

- feat(subscriptions): add canonical activation workflow


### 2026-10-17 22:11 UTC — pre-push (`main` → origin) @ `7672818`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-17 22:29 UTC — commit `24e23dc`

- feat(billing): gate canonical manual production activation


### 2026-10-17 22:51 UTC — pre-push (`main` → origin) @ `24e23dc`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-18 08:53 UTC — commit `49c8965`

- feat(billing): complete canonical subscription operations


### 2026-10-18 08:53 UTC — pre-push (`main` → origin) @ `49c8965`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-18 09:10 UTC — commit `9bb0dc2`

- feat(subscriptions): complete canonical staff operations


### 2026-10-18 09:10 UTC — pre-push (`main` → origin) @ `9bb0dc2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-18 09:49 UTC — commit `b644bf3`

- feat(billing): add owner-approved migration campaigns


### 2026-10-18 09:49 UTC — pre-push (`main` → origin) @ `b644bf3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-18 10:15 UTC — commit `d25424f`

- fix(billing): resolve encoded migration review IDs


### 2026-10-18 10:15 UTC — pre-push (`main` → origin) @ `d25424f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-19 00:02 UTC — commit `8042eb6`

- fix(billing): classify one-off migration invoices


### 2026-10-19 00:02 UTC — pre-push (`main` → origin) @ `8042eb6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-19 00:05 UTC — commit `244b15b`

- fix(billing): retain signed manual pilot review


### 2026-10-19 00:05 UTC — pre-push (`main` → origin) @ `244b15b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-19 00:11 UTC — commit `5d8d657`

- fix(billing): filter one-off invoice campaign sources


### 2026-10-19 00:11 UTC — pre-push (`main` → origin) @ `5d8d657`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-19 10:38 UTC — commit `3c1ac25`

- feat: simplify individual customer migration


### 2026-10-19 10:38 UTC — pre-push (`main` → origin) @ `3c1ac25`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-19 15:19 UTC — commit `26c3e14`

- fix: simplify canonical migration candidates


### 2026-10-19 15:19 UTC — pre-push (`main` → origin) @ `26c3e14`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-19 15:22 UTC — commit `cf1cde9`

- test: cover canceled migration history


### 2026-10-19 15:22 UTC — pre-push (`main` → origin) @ `cf1cde9`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-19 15:25 UTC — commit `517cc07`

- fix: exclude closed authorities from service mapping


### 2026-10-19 15:25 UTC — pre-push (`main` → origin) @ `517cc07`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-19 15:32 UTC — commit `833d96d`

- test: verify historical manual review mapping


### 2026-10-19 15:32 UTC — pre-push (`main` → origin) @ `833d96d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-19 15:56 UTC — commit `1f28a4d`

- feat: automate manual subscription migration


### 2026-10-19 15:57 UTC — pre-push (`main` → origin) @ `1f28a4d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-19 16:13 UTC — commit `6dd7ce6`

- fix: scope canonical migration activation


### 2026-10-19 16:13 UTC — pre-push (`main` → origin) @ `6dd7ce6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-19 16:37 UTC — commit `073cad2`

- feat: improve operations dashboard


### 2026-10-19 16:37 UTC — pre-push (`main` → origin) @ `073cad2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-19 20:36 UTC — commit `2d12594`

- fix: promote invoice-backed migration shadows


### 2026-10-19 20:36 UTC — pre-push (`main` → origin) @ `2d12594`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-19 22:07 UTC — commit `3a6ae1d`

- feat: support four-month migration terms


### 2026-10-19 22:07 UTC — pre-push (`main` → origin) @ `3a6ae1d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-19 23:26 UTC — commit `5c75bef`

- feat: simplify subscription operations ui


### 2026-10-19 23:26 UTC — pre-push (`main` → origin) @ `5c75bef`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-19 23:46 UTC — commit `5939638`

- feat: refine subscription operations dashboard


### 2026-10-19 23:46 UTC — pre-push (`main` → origin) @ `5939638`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-19 23:50 UTC — commit `1a1611f`

- feat: move renewal operations into subscriptions


### 2026-10-19 23:50 UTC — pre-push (`main` → origin) @ `1a1611f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 00:08 UTC — commit `36ee730`

- feat: build customer subscription workspace


### 2026-10-20 00:08 UTC — pre-push (`main` → origin) @ `36ee730`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 00:11 UTC — commit `b0f2110`

- chore: simplify staff subscription language


### 2026-10-20 00:11 UTC — pre-push (`main` → origin) @ `b0f2110`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 00:19 UTC — commit `e0b549f`

- feat: make subscription detail actionable


### 2026-10-20 00:19 UTC — pre-push (`main` → origin) @ `e0b549f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 00:30 UTC — commit `d14837a`

- Polish customer subscriptions page


### 2026-10-20 00:30 UTC — pre-push (`main` → origin) @ `d14837a`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 00:34 UTC — commit `0873341`

- feat: adopt existing Stripe subscriptions


### 2026-10-20 00:34 UTC — pre-push (`main` → origin) @ `0873341`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 01:09 UTC — commit `e09c469`

- Simplify subscription detail navigation


### 2026-10-20 01:18 UTC — pre-push (`main` → origin) @ `e09c469`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 01:38 UTC — commit `0f52100`

- Add service management modal


### 2026-10-20 01:38 UTC — pre-push (`main` → origin) @ `0f52100`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 01:59 UTC — commit `1b58498`

- Add per-service pause controls


### 2026-10-20 01:59 UTC — pre-push (`main` → origin) @ `1b58498`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 02:05 UTC — commit `84ecf8f`

- Show paused legacy device assignments


### 2026-10-20 02:05 UTC — pre-push (`main` → origin) @ `84ecf8f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 10:01 UTC — commit `1605634`

- Rename paused device assignment text


### 2026-10-20 10:01 UTC — pre-push (`main` → origin) @ `1605634`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 10:48 UTC — commit `277baf1`

- Remove redundant customer subscription actions


### 2026-10-20 10:48 UTC — pre-push (`main` → origin) @ `277baf1`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 10:49 UTC — commit `e2f7c6e`

- Clarify subscription asset naming


### 2026-10-20 10:49 UTC — pre-push (`main` → origin) @ `e2f7c6e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 11:40 UTC — commit `1f50221`

- Clarify customer payment and invoice status


### 2026-10-20 11:40 UTC — pre-push (`main` → origin) @ `1f50221`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 13:23 UTC — commit `89a464a`

- feat(billing): add unified financial workspace


### 2026-10-20 13:23 UTC — pre-push (`main` → origin) @ `89a464a`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 13:28 UTC — commit `e90396f`

- fix(billing): include draft invoice filtering


### 2026-10-20 13:28 UTC — pre-push (`main` → origin) @ `e90396f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 15:01 UTC — commit `5c50fa6`

- feat(customers): refine billing activity view


### 2026-10-20 15:02 UTC — pre-push (`main` → origin) @ `5c50fa6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 15:11 UTC — commit `5c7723e`

- fix(billing): restore recurring invoice workspace access


### 2026-10-20 15:11 UTC — pre-push (`main` → origin) @ `5c7723e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 19:03 UTC — commit `9582b41`

- fix(billing): ignore stale service due dates in overdue status


### 2026-10-20 19:03 UTC — pre-push (`main` → origin) @ `9582b41`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 21:11 UTC — commit `aab7611`

- fix(billing): reconcile latest Stripe invoice automatically


### 2026-10-20 21:11 UTC — pre-push (`main` → origin) @ `aab7611`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 21:17 UTC — commit `73affc5`

- Improve recent payment reference display


### 2026-10-20 21:22 UTC — pre-push (`main` → origin) @ `73affc5`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-20 22:08 UTC — commit `f7c14c7`

- feat(billing): complete subscription migration operations


### 2026-10-20 22:08 UTC — pre-push (`main` → origin) @ `f7c14c7`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-21 01:23 UTC — commit `017c629`

- feat(inventory): improve device and SIM workflows


### 2026-10-21 01:27 UTC — pre-push (`main` → origin) @ `017c629`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-21 01:37 UTC — commit `0104770`

- fix(inventory): align device table with operations view


### 2026-10-21 01:37 UTC — pre-push (`main` → origin) @ `0104770`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-21 01:39 UTC — commit `6aced9d`

- fix(inventory): align SIM table with operations view


### 2026-10-21 01:39 UTC — pre-push (`main` → origin) @ `6aced9d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-21 02:08 UTC — commit `b4705b7`

- fix(inventory): refine SIM detail operations view


### 2026-10-21 02:12 UTC — commit `c92e46c`

- fix: guard device assignment and service workflows


### 2026-10-21 02:12 UTC — pre-push (`main` → origin) @ `c92e46c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-21 02:12 UTC — pre-push (`main` → origin) @ `c92e46c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-21 02:12 UTC — commit `3f0cccd`

- docs: record workflow correction context


### 2026-10-21 02:12 UTC — pre-push (`main` → origin) @ `3f0cccd`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-21 02:12 UTC — commit `a6ec265`

- docs: record final push context


### 2026-10-21 02:26 UTC — commit `95c4f11`

- feat(inventory): add guided replacement and SIM swap flows


### 2026-10-21 02:45 UTC — commit `4a801ac`

- Repair four-month legacy subscriptions


### 2026-10-21 02:45 UTC — pre-push (`main` → origin) @ `4a801ac`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-21 03:25 UTC — commit `ef2abff`

- feat(subscriptions): refresh canonical workspace


### 2026-10-21 03:25 UTC — pre-push (`main` → origin) @ `ef2abff`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-21 03:28 UTC — commit `8df3927`

- feat(subscriptions): add service table navigation


### 2026-10-21 03:28 UTC — pre-push (`main` → origin) @ `8df3927`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-21 10:40 UTC — commit `aa5b4e5`

- fix(customers): show legacy assignments before subscription setup


### 2026-10-21 10:40 UTC — pre-push (`main` → origin) @ `aa5b4e5`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-21 11:07 UTC — commit `6496e00`

- fix(subscriptions): deliver canonical detail workspace


### 2026-10-21 11:07 UTC — pre-push (`main` → origin) @ `6496e00`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-21 11:18 UTC — commit `d37316e`

- feat(subscriptions): add global workspace insights


### 2026-10-21 11:18 UTC — pre-push (`main` → origin) @ `d37316e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-21 11:32 UTC — commit `2a282b3`

- feat(subscriptions): manage tracker operations in place


### 2026-10-21 11:33 UTC — pre-push (`main` → origin) @ `2a282b3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-21 15:50 UTC — commit `0e10cf8`

- refactor(subscriptions): consolidate customer management UX


### 2026-10-21 16:04 UTC — pre-push (`main` → origin) @ `0e10cf8`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-21 20:39 UTC — commit `43b8cfb`

- Revert "refactor(subscriptions): consolidate customer management UX"


### 2026-10-21 20:45 UTC — pre-push (`main` → origin) @ `43b8cfb`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-22 02:19 UTC — commit `16e0464`

- Refine subscription detail workflow


### 2026-10-22 02:19 UTC — pre-push (`main` → origin) @ `16e0464`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-22 11:22 UTC — commit `38acafb`

- feat: unify expenses and vendor bills


### 2026-10-22 11:22 UTC — pre-push (`main` → origin) @ `38acafb`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-22 11:35 UTC — commit `4982f32`

- data: consolidate Kerry expenses under Kerry A


### 2026-10-22 11:35 UTC — pre-push (`main` → origin) @ `4982f32`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-28 12:36 UTC — commit `a1b0008`

- feat: add new customer workspace


### 2026-10-28 12:36 UTC — pre-push (`main` → origin) @ `a1b0008`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-28 12:42 UTC — commit `e5e8185`

- fix(db): correct Kerry vendor consolidation migration SQL


### 2026-10-28 12:42 UTC — pre-push (`main` → origin) @ `e5e8185`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-28 13:33 UTC — commit `d9bc0ec`

- feat: mobile-optimize admin shell and Customer (New) page


### 2026-10-28 13:33 UTC — pre-push (`main` → origin) @ `d9bc0ec`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-30 12:43 UTC — commit `207e5eb`

- feat(subscriptions): unified subscription workflow with 6-step wizard, contextual add-service, and agreed partial-period charges


### 2026-10-30 12:43 UTC — pre-push (`main` → origin) @ `207e5eb`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-30 — Agent notes for `207e5eb` (unified subscription workflow)

- Pushed to `main` (https://github.com/ellodanem/tlportal.git). Vercel reported the production deployment for `207e5eb` as successful (GitHub commit status); migration was applied by the build step, not queried independently.
- Schema (additive only): migration `20261030120000_subscription_service_adjustments` adds `SubscriptionAdjustmentMethod`, nullable unique `creationKey` on `CustomerSubscription` and `SubscriptionItem`, and table `SubscriptionItemInitialAdjustment` (agreed partial-period charge; not an invoice).
- UI: six-step new-subscription wizard, single subscription details screen with one Add service action, contextual 3-step add-service flow (`/admin/subscriptions/canonical/[id]/add-service`), compact customer subscriptions list. Details in `docs/subscription-workflow.md`.
- Safety: none of the new flows create invoices, call Stripe or notify customers. Adjustment invoice creation is disabled in production until `CANONICAL_SUBSCRIPTION_OPERATIONS_ENABLED=true`.
- Not committed (owner's earlier work, left untouched): billing/Stripe reconciliation files listed in `docs/cursor-agent-handoff.md`. `tests/canonical-subscription-admin.test.ts` "customer billing keeps financial history..." fails because that uncommitted work renamed "Manage renewals" on the billing page.
### 2026-10-30 12:58 UTC — commit `c3627bf`

- feat(subscriptions): searchable scrollable device picker in add-service flow


### 2026-10-30 12:58 UTC — pre-push (`main` → origin) @ `c3627bf`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-30 - Agent notes for `c3627bf`

- Add-service hardware step: the device dropdown is now a searchable, scrollable list (search by name, IMEI or SIM). UI only; no schema or billing change.

### 2026-10-30 13:05 UTC — commit `dbd06af`

- feat(subscriptions): add devices link to hardware picker


### 2026-10-30 13:06 UTC — pre-push (`main` → origin) @ `dbd06af`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


- Agent notes: Added `Open Devices ↗` to the searchable hardware picker. It opens `/admin/devices` in a new tab with `noopener noreferrer`, preserving the add-service workflow. `tsc` and focused ESLint passed; pushed to `main`.
### 2026-10-30 13:11 UTC — commit `ad04a09`

- fix(subscriptions): search hardware picker by IMEI and ICCID


### 2026-10-30 13:11 UTC — pre-push (`main` → origin) @ `ad04a09`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

- Agent notes: Hardware picker in add-service flow now loads and searches IMEI and SIM ICCID (previously only label/SIM label, so IMEI search always returned nothing) and shows the IMEI on each row. Pushed to `main`.


### 2026-10-30 13:24 UTC — commit `3e711d7`

- Create agreed-charge invoices as editable drafts first


### 2026-10-30 13:24 UTC — pre-push (`main` → origin) @ `3e711d7`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


- Agent notes (3e711d7): Agreed partial-period charges now create a DRAFT invoice (service option finalize:false) and redirect to /admin/tl-invoices/[id] so staff can add lines (e.g. hardware fee) and finalize. Detail screen shows Draft invoice state and fixes the invoice link route. Migration 20261030140000_adjustment_invoice_set_null makes SubscriptionItemInitialAdjustment.invoiceId FK ON DELETE SET NULL so discarding a draft is allowed. Drafts are already excluded from outstanding balance/collection health. Vercel reported success.

### 2026-10-30 13:45 UTC — commit `05b9a50`

- fix(customers): route subscription links to new flow


### 2026-10-30 13:45 UTC — pre-push (`main` → origin) @ `05b9a50`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-30 14:07 UTC — commit `b2c90d6`

- fix(customers): open customer subscription details


### 2026-10-30 14:07 UTC — pre-push (`main` → origin) @ `b2c90d6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-10-30 14:23 UTC — commit `8b5a3b2`

- feat(subscriptions): group main subscriptions list by customer with simplified summary and filters


### 2026-10-30 14:23 UTC — pre-push (`main` → origin) @ `8b5a3b2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


- Agent notes (8b5a3b2, pushed to origin/main): redesigned `/admin/subscriptions/canonical` — one row per canonical customer id with expandable subscriptions, compact summary strip, single toolbar (search / status / billing frequency / optional columns). Presentation only: no schema, billing, Stripe, or subscription record changes. New `lib/domain/canonical-subscription-workspace.ts` and `components/admin/subscriptions-workspace.tsx`; `getCanonicalSubscriptionWorkspace` now returns grouped results; service count now excludes ended/canceled services on current subscriptions. Pre-existing unrelated test failure: `customer billing keeps financial history separate...` expects "Manage renewals".

- Agent notes (subscription consolidation, committed next): subscription detail rebuilt as route tabs under `app/admin/subscriptions/canonical/[subscriptionId]/(tabs)` (overview, services, services/[itemId], billing, billing/annual-adjustment, invoices, activity, advanced); old `canonical-subscription-detail-workspace.tsx` and its accordions removed; `/add-service` is the single add-service entry and handles drafts. Server-side canonical ownership guards (`lib/domain/canonical-ownership.ts`, `lib/services/canonical-ownership-guard-service.ts`) block legacy schedule/billing-mode/subscription/renewal mutation of canonical-owned data. Shared financial ledger (`lib/domain/financial-ledger.ts`, `lib/services/financial-ledger-service.ts`) feeds customer Billing and the subscription Invoices tab; unlinked invoices labelled "Not linked to a subscription". Write-on-render removed (Stripe reconcile on customer pages; WhatsApp mark-read now a client effect). Traqcare passwords no longer serialised to client; reveal action is audited. No schema changes. Tests: 276 pass; `next build` OK with dummy DATABASE_URL (`npm run build` needs DB for `prisma migrate deploy`).

### 2026-11-01 23:55 UTC — commit `c614c15`

- feat(subscriptions): route-based subscription detail, canonical ownership guards, shared financial ledger


### 2026-11-01 23:55 UTC — commit `2614988`

- docs: log subscription consolidation commit in PROJECT_CONTEXT


### 2026-11-01 23:55 UTC — pre-push (`main` → origin) @ `2614988`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-01 23:57 UTC — commit `557148e`

- feat(customers): canonical-aware customer surfaces and on-demand portal credential reveal


### 2026-11-01 23:57 UTC — commit `e1693f1`

- docs: log subscription consolidation push in PROJECT_CONTEXT


### 2026-11-01 23:57 UTC — pre-push (`main` → origin) @ `e1693f1`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

- Agent notes (e1693f1, pushed to origin/main; code landed in c614c15): route-based subscription detail (Overview/Services/Billing/Invoices/Activity/Advanced), server-side canonical ownership guards, shared financial ledger with a 'Not linked to a subscription' label, write-on-render removed, customer surfaces made canonical-aware, stored Traqcare passwords no longer serialised to the client (audited reveal action). No schema changes. Tests 276/276, tsc clean, next build OK. Deferred: encrypting stored credentials, customers-list row expander link, list query N+1.


### 2026-11-02 00:37 UTC — commit `583cd90`

- feat(subscriptions): live Stripe quantity check on canonical subscription pages

- Agent notes (583cd90, not pushed): canonical subscription tabs layout renders StripeQuantityCheck (Suspense, live Stripe read) for canonical stripe_autocharge agreements. Compares Stripe quantity with services billable at next renewal (lib/domain/canonical-stripe-quantity-check.ts); reuses StripeSyncPanel push only when the legacy device count equals the service count, else a warning linking to subscription operations. Trigger: Kurt Dieudonna's resumed HQ3037 was missing from the canonical adoption (paused at adoption time), was re-added via Add service; Stripe was left at quantity 4. Committed only these files; a parallel billing-route move remains uncommitted in the working tree.


### 2026-11-02 00:42 UTC — commit `bf0f9e3`

- feat(billing): nightly Stripe vehicle quantity audit with staff SMS


### 2026-11-02 00:42 UTC — commit `577b51f`

- feat(subscriptions): move customer billing into Subscriptions, redirect old URL, fix legacy links


- Agent notes (577b51f, not pushed): customer billing page moved to /admin/subscriptions/customers/[customerId]/billing (Subscriptions breadcrumb, per-subscription switcher, View customer -> Customer (New)); /admin/customers/[id]/billing is now a permanentRedirect that preserves the query string (?setup=1, ?stripe=...). All hrefs and revalidatePath calls swept to the new path; tests/customer-billing-route.test.ts fails if the old path reappears. Canonical subscriptions link to their own Billing & renewal tab; a schedule derived from a canonical subscription says 'Manage on subscription' (legacy standalone schedules still use /admin/recurring-invoices/[id]); Stripe quantity warning and invoice 'From recurring schedule' no longer point at legacy renewals/schedule pages. Billing readiness warnings (nativeBillingReadinessIssues) now show only for manual_invoice subscriptions; the underlying execution check is unchanged. Old Customers workspace tabs (Overview, Subscriptions, Statements, Messages, Activity) intentionally left in place. Left out of this commit because they belong to a parallel change: canonical-native-billing-service.ts and subscription-header.tsx (opening-invoice balance) and the opening-invoice hunk in customers/[id]/subscriptions/page.tsx. Tests 290/290, tsc and eslint clean.

### 2026-11-02 00:45 UTC — commit `ad7da26`

- feat(devices): next-step prompt after resume and card-billing note in add-service


### 2026-11-02 00:47 UTC — pre-push (`main` → origin) @ `ad7da26`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

- Agent notes (ad7da26, pushed to origin/main with 583cd90, bf0f9e3, 577b51f): bf0f9e3 adds daily cron /api/cron/stripe-quantity-audit (04:25 UTC, Hobby-safe; ?dryRun=1) that compares Stripe quantity with canonical billable services or legacy Stripe-track devices, records illing.stripe_quantity_drift / _resolved events, and texts billing alert phones only on new/changed drift. ad7da26: device resume returns a follow-up (Add to subscription when the device is not a canonical service, else Update Stripe quantity); notice persists until Done because resume skips revalidatePath when a follow-up is shown (admin pages are dynamic, no data cache). Known gap, not fixed: a canonical-linked paused assignment cannot be resumed anywhere (device action rejects linked assignments; canonical workflow has pause only). Opening-invoice and customer-workspace-tab changes remain uncommitted (parallel work).


### 2026-11-02 00:50 UTC — commit `84b8752`

- feat: consolidate customer subscription workspace


### 2026-11-02 00:50 UTC — pre-push (`main` → origin) @ `84b8752`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 00:51 UTC — commit `6609c27`

- feat(subscriptions): point customer entry points at the Subscriptions customer workspace


- Agent notes (84b8752 + 6609c27): customer workspace added under Subscriptions at /admin/subscriptions/customers/[customerId]/{billing,statements,messages,activity} with a shared layout (breadcrumb, subscription switcher, View customer -> Customer (New), real-route tab bar); index redirects to billing. Statements/Messages/Activity bodies extracted to shared panels (customer-statements-panel, customer-messages-panel, customer-activity-panel) used by BOTH the new tabs and the original /admin/customers/[id]/* tabs, which are intentionally kept for now (same URLs, headers, CustomerSubnav). Server actions that change messages/activity data (messages/actions, note-actions, billing-actions, message-templates/actions) revalidate BOTH the old and new paths until the old workspace is retired. Entry points moved: Customer (New) detail has Billing/Statements/Messages/Activity links, a View billing link on Outstanding and View all on Recent Activity; subscription breadcrumb opens Customer (New); old workspace Message button opens the new Messages tab. Known leftover: Customer (New) 'View subscriptions' still opens /admin/customers/[id]/subscriptions when a customer has several subscriptions. Note: 84b8752 (committed by a parallel agent with git add -A) also bundled these files. Tests 307/307, tsc, eslint and next build (compile only, not the migrate step) clean.

### 2026-11-02 00:51 UTC — commit `7d3168c`

- docs: log customer workspace move and entry points in PROJECT_CONTEXT


### 2026-11-02 00:51 UTC — pre-push (`main` → origin) @ `7d3168c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 01:01 UTC — commit `b736c10`

- ﻿feat(devices): record unrecoverable assets (e.g. sunk boat) as lost and end billing


### 2026-11-02 01:01 UTC — commit `fe502de`

- feat(devices): record unrecoverable assets (e.g. sunk boat) as lost and end billing


- Agent notes (fe502de; `b736c10` above is the pre-amend SHA, same change, fixed a stray BOM in the subject): "Asset lost / unrecoverable" workflow for devices whose asset is gone for good (e.g. a sunk boat). New `lib/domain/asset-loss.ts` (reasons, note/date helpers) and `lib/services/asset-loss-service.ts` (`recordCanonicalAssetLoss` / `recordLegacyAssetLoss`). In one Serializable transaction it ends billing (canonical: item `billingEffectiveUntil` + rate cut-off; legacy: ends the assignment's non-canonical recurring schedules), cancels the installation with `endDate` = loss date, sets the device to `lost` and unlinks its SIM, appends an audit note to device + assignment and writes an OperationalEvent (`subscription.asset_lost` / `assignment.asset_lost`). Existing invoices are never changed; unpaid ones dated on/after the loss date are returned and shown to staff to void/write off manually. `scheduleSubscriptionItemEnd` was split into `scheduleSubscriptionItemEndInTransaction` (same behaviour) so the end is atomic with the loss. UI: red card on the canonical service page (stays mounted after success so the result notice survives the refresh) and a form on the legacy device Assignment tab (canonical devices get a pointer to the subscription page). Tests: tests/asset-loss.test.ts (unit, 310/310 pass, tsc clean) plus two Postgres integration tests in tests/postgres/device-assignment-operations.integration.ts that were NOT run (no local DB) - run `npm run test:postgres-foundation` before relying on this. Only these files were committed; other uncommitted work in the tree (paused-service billing: service-pause-service, subscription-service-addition-service, canonical-native-billing, canonical-stripe-quantity-check, customer-subscription-reconciliation, format.ts, and the pause/resume parts of canonical actions/operations-form/service-details, tests/paused-service-billing.test.ts) belongs to a separate change and was left untouched.
### 2026-11-02 01:02 UTC — commit `07c03e4`

- docs: log asset-loss workflow in PROJECT_CONTEXT


### 2026-11-02 01:02 UTC — commit `d5b45d6`

- feat(subscriptions): paused services drop out of the next renewal


### 2026-11-02 01:02 UTC — pre-push (`main` → origin) @ `d5b45d6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 � Agent notes: paused services drop out of renewal (`d5b45d6`, `main` ? origin)

- Plain Pause on a canonical service now sets the `SubscriptionItem` to `paused` in the same transaction as the tracker (opt-in `pauseSubscriptionItem`); Resume sets it back to `active` (`resumeSubscriptionItem`). No refunds or credits; Stripe is never changed automatically.
- Paused items are excluded from `resolveCanonicalBillingCycle` planning (`requireActive: false`), `billableServiceCountAtRenewal` (Stripe check and nightly audit), the add-service preview, reconciliation totals and the UI `billsOnDate`.
- Vehicle-sold and asset-loss flows unchanged (they end billing by `billingEffectiveUntil`); Resume is refused for services with a billing end date.
- Add-service preview `effectiveAtRenewal` now honours `billingEffectiveUntil`.
- Ops: Sharm Charles legitimately has 6 trackers (replacement tracker bought after a sale); IMEI/SIM corrected manually in the back end. Kurt Dieudonna's Stripe quantity must be 5 before the Nov 15 renewal.
- Pushed together with the parallel asset-loss workstream's push; no DB-backed test of pause/resume has been run.

### 2026-11-02 01:02 UTC — commit `f991c6b`

- docs: log paused-service billing change in PROJECT_CONTEXT


### 2026-11-02 01:02 UTC — pre-push (`main` → origin) @ `f991c6b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 01:35 UTC — commit `5c0a64a`

- feat(subscriptions): list ended services separately from billable ones


- Agent notes (5c0a64a): Services tab now separates ended services from billable ones. New `lib/domain/canonical-service-lifecycle.ts`: a service is ended if its status is ended/canceled OR its `billingEffectiveUntil` is today or earlier (the stored status stays `active` after the end date passes - nothing flips it - so this is derived at display time, matching the half-open [from, until) billing window). "Billable services (n)" lists only services still billed (paused and future-dated ends stay); ended ones appear in an always-visible muted "Ended services" section (the repo test forbids collapsed `<details>` in subscription surfaces) with the reason (asset lost / vehicle sold, read from the assignment notes/pauseNote), historical rate and only an Open link - no Quick actions. The customer subscriptions "Billable services" tile uses `countBillableServices`. Display only: no billing, status or schema change. Tests 322/322, tsc and eslint clean on the staged tree. KNOWN GAPS left on purpose (they sit in another session's uncommitted files): `billableServiceCount` in canonical-subscription-admin-service.ts (subscriptions list count) and `resolveServiceActionAvailability` / service-details still use stored status only, so an ended-by-date service still counts there and still offers actions on its single-service page; switch them to `isServiceBillingEnded` once that work lands.
### 2026-11-02 01:35 UTC — commit `08a4545`

- docs: log ended-services split in PROJECT_CONTEXT


### 2026-11-02 01:35 UTC — pre-push (`main` → origin) @ `08a4545`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 01:37 UTC — pre-push (`main` → origin) @ `08a4545`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 01:41 UTC — commit `fde1ef2`

- feat(subscriptions): drop Overview tab, land on Services

- Agent notes (fde1ef2): Removed the subscription Overview tab (UX review: it duplicated the Services list without actions). `/admin/subscriptions/canonical/[id]` now redirects to `/services` and forwards the query string, so old links, bookmarks and post-action `?error=` / `?pilot=` redirects still work. `overview-tab.tsx` became `subscription-notices.tsx` (the services preview was deleted): errors, collection / source-authority / billing-readiness warnings, uninvoiced-adjustment notice and the draft activation checklist + initial billing decision now render above the services card on the Services tab, and render nothing when healthy. `subscriptionTabs` no longer has `overview`; `activeSubscriptionTab` falls back to `services`. Tests updated (subscription-consolidation, canonical-subscription-admin; canonical-service-screen.test.ts is another session's untracked file - its tab-label assertion was updated in the working tree only). tsc + eslint clean, 76/76 on the touched suites. No schema changes.


### 2026-11-02 01:44 UTC — commit `bda4f0c`

- feat(subscriptions): redesign the single-service screen


- Agent notes (bda4f0c): UI-only redesign of the single-service screen (`/admin/subscriptions/canonical/[id]/services/[itemId]`) plus a new read-only full-history route (`.../services/[itemId]/history`). New: `lib/domain/canonical-service-presentation.ts` (current/scheduled rate display + action availability with reasons), `lib/domain/canonical-service-history.ts` (unified history rows), `summary-strip.tsx`, `service-history.tsx`, `service-action-dialog.tsx` (focus-trapped modal; Escape/Tab on document), `service-action-panels.tsx` (transfer / vehicle sold / asset lost as edit -> review -> confirm dialogs, single-submit guard, loss acknowledgement; Replace tracker, Swap SIM, Manage rate, Pause/Resume), `icons.tsx`. Changed: `service-details.tsx` (rewritten), `subscription-header.tsx` (summary strip), `stripe-quantity-check.tsx` (quiet in-sync line, mismatch warning unchanged), `canonical-subscription-operations-form.tsx` (removed superseded transfer/sale/loss forms; same server actions), `canonical-subscription-page-data.ts` (`loadServiceHistory`, read-only), `canonical-subscription-admin-service.ts` (two read-only includes: `successorItem`, assignment `simCard`). No schema, billing, Stripe, proration, effective-date or inventory-lifecycle changes; no server action signatures changed. Verified in a clean worktree at `1d42e0e` + this commit: tsc clean, ESLint clean on touched areas, 368/368 tests, `next build` OK. Visual check on a synthetic preview (since removed) at desktop and 390px; the check found and fixed Escape being ignored after the review step swapped focus out. The other session's uncommitted work (billing dates, lifecycle, billing-tab, actions.ts) was deliberately left out of this commit. Scheduled-end still lives in the Services list quick-actions modal.


### 2026-11-02 01:49 UTC — pre-push (`main` → origin) @ `a38259e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 01:49 UTC — commit `c954734`

- docs: log count correction push in PROJECT_CONTEXT


### 2026-11-02 01:49 UTC — pre-push (`main` → origin) @ `c954734`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 01:50 UTC — commit `0778d18`

- feat(subscriptions): searchable hardware picker


### 2026-11-02 01:50 UTC — pre-push (`main` → origin) @ `0778d18`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 01:57 UTC — commit `f87e9cb`

- fix(subscriptions): keep customer billing as sole billing link


### 2026-11-02 01:57 UTC — pre-push (`main` → origin) @ `f87e9cb`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 02:03 UTC — commit `6e96f05`

- fix(subscriptions): link billing actions to new workspace


### 2026-11-02 02:03 UTC — commit `98791a3`

- docs: log subscription navigation fix


### 2026-11-02 02:03 UTC — pre-push (`main` → origin) @ `98791a3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 02:09 UTC — commit `9b4f623`

- feat(subscriptions): tabbed quick actions modal with change previews


### 2026-11-02 02:09 UTC — pre-push (`main` → origin) @ `9b4f623`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 02:10 UTC — commit `546c25f`

- fix(subscriptions): View subscriptions opens that customer's subscriptions


### 2026-11-02 02:10 UTC — commit `8b12e40`

- docs: log customer-specific subscriptions link


### 2026-11-02 02:10 UTC — pre-push (`main` → origin) @ `8b12e40`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 02:12 UTC — commit `47bfd1f`

- fix(subscriptions): remove generic billing link from invoices


### 2026-11-02 02:12 UTC — pre-push (`main` → origin) @ `47bfd1f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 02:12 UTC — commit `901762b`

- feat(subscriptions): separate ended services into tab


### 2026-11-02 02:12 UTC — pre-push (`main` → origin) @ `901762b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 02:25 UTC — commit `6fef649`

- feat(subscriptions): merge billing and invoices tabs into one Billing tab

- Agent notes: subscription detail tabs go from five to four (Services, Billing, Activity, Advanced). Billing now shows Next charge and How it is collected, then one invoice list with payments on the invoice they paid (All/Open/Paid via `?show=`). MRR only shown on non-monthly cycles; header-strip figures no longer repeated. `/invoices` route now redirects to `/billing`; `invoices-tab.tsx` removed; `SubscriptionLedgerTable` added to `financial-ledger-table.tsx`. Pre-existing unrelated failure left alone: `canonical workflow confirms commercial changes...` ("Assign hardware later").


### 2026-11-02 02:25 UTC — commit `a73047a`

- docs: log billing tab merge


### 2026-11-02 02:25 UTC — pre-push (`main` → origin) @ `a73047a`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 02:30 UTC — commit `608b5f6`

- feat(subscriptions): activate legacy installed devices as billable services


### 2026-11-02 02:30 UTC — pre-push (`main` → origin) @ `608b5f6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

- Agent notes: legacy installed devices (open ServiceAssignment with no subscription item) can now be activated from the customer Subscriptions page. Per-row Activate as service / Add to subscription (sole live subscription), and Activate all N as one subscription, deep-link to `canonical/new?assignmentId=` / `?customerId=&assignments=all` and `[subscriptionId]/add-service?assignmentId=`. The onboarding wizard now adopts an existing assignment via `serviceAssignmentId` (same-customer, unlinked, not combined with a stock deviceId) instead of only stock devices. Service start date still defaults to today (legacy start dates are not carried over). The migration campaign (`/admin/subscriptions/canonical/migrations`) only handles legacy recurring schedules, not bare assignments. Pre-existing unrelated test failures left alone: `Assign hardware later` text check and `customerId` in workspace search-params test. Untracked billing-date-correction WIP intentionally not committed.


### 2026-11-02 02:30 UTC — commit `6b61d48`

- docs: log legacy device activation in PROJECT_CONTEXT


### 2026-11-02 02:30 UTC — pre-push (`main` → origin) @ `6b61d48`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 02:39 UTC — commit `e4cf642`

- feat(devices): search replacement devices


### 2026-11-02 02:39 UTC — pre-push (`main` → origin) @ `e4cf642`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 02:42 UTC — commit `714765c`

- feat(subscriptions): correct wrong start/renewal dates before any billing

- Agent notes: added `Entered the wrong start or renewal date?` on the subscription Billing tab (manual-invoice, manageable subscriptions). New `correctCanonicalBillingDatesAction` (staff-guarded, reason + confirmation required, audited as `subscription.billing_dates_corrected`) calls `correctSubscriptionBillingDates` which moves subscription, service, rate, derived recurring schedule and installed-device due dates in one serializable transaction. Locked once any invoice, provider link, billing operation, generated schedule invoice or partial-period charge exists. Pure rules in `lib/domain/canonical-billing-date-correction.ts`. Pre-existing unrelated failure left alone: `Assign hardware later` text check.


### 2026-11-02 02:42 UTC — commit `b16d99c`

- docs: log billing date correction in PROJECT_CONTEXT


### 2026-11-02 02:42 UTC — pre-push (`main` → origin) @ `b16d99c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 02:53 UTC — commit `29dc279`

- feat(subscriptions): merge same-term subscriptions into one

- Agent notes: new `/admin/subscriptions/canonical/merge?customerId=` screen and `mergeCanonicalSubscriptionsAction` fold same-customer subscriptions with identical terms (cycle, currency, renewal date, manual-invoice collection, lifecycle draft/pending/active, grace period) into one so the customer gets one invoice with a line per service. Canonical invoice lines are derived from items at generation time, so the merge only moves `SubscriptionItem` rows to the target (rates, assignments, adjustments, history follow), ends the sources' open recurring schedules and sets sources to ended (canceled if draft) in one serializable transaction. Locked once any invoice, provider link, billing operation, generated schedule invoice or invoiced adjustment exists on target or sources; schedule payment terms must match. Pure rules in `lib/domain/canonical-subscription-merge.ts`; service in `lib/services/canonical-subscription-merge-service.ts`; customer Subscriptions page shows a Review merge banner. Fixed an earlier regression: the Billing-tab date-correction section used a collapsed `<details>` (forbidden by `subscription-consolidation` tests); it is now a visible card. DB layer not exercised against a live database (DATABASE_URL may point at Neon); covered by domain tests and source assertions. Pre-existing unrelated failures left alone: `Assign hardware later` text check and `customerId` in workspace search-params test.


### 2026-11-02 02:53 UTC — commit `1bb8a8d`

- docs: log subscription merge in PROJECT_CONTEXT


### 2026-11-02 02:53 UTC — pre-push (`main` → origin) @ `1bb8a8d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 10:54 UTC — commit `8509f52`

- feat(subscriptions): always-visible merge entry points and clearer nothing-to-merge diagnostics

- Agent notes: the merge hint banner only renders when strict grouping matches, so added permanent entry points: a `Merge subscriptions` button on the customer Subscriptions page (2+ current subscriptions) and a `Review merge` row inside expanded customer groups on the subscriptions list. The merge screen's empty state now shows each subscription's terms (cycle, currency, renewal, collection, status, grace) side by side. Could not query the production database from the agent environment (no DATABASE_URL locally), so why the banner did not group Blue Taxi's five is unconfirmed.


### 2026-11-02 10:54 UTC — commit `ae04e5d`

- docs: log merge entry points in PROJECT_CONTEXT


### 2026-11-02 10:54 UTC — pre-push (`main` → origin) @ `ae04e5d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 11:13 UTC — commit `3394693`

- chore(scripts): owner-run merge of a customer's same-term subscriptions

- Agent notes: production data change at the owner's request: merged Blue Taxi (customer 668a5712) five single-vehicle annual manual-invoice subscriptions renewing 2027-01-27 into `60f3967f`, via `scripts/merge-customer-subscriptions.ts --apply` (dry run first; no blockers, none invoiced). Kept subscription now has 5 active services at EC$300/year each with their devices and one active schedule (next issue 2027-01-27); `d839fb6d`, `f24cb5b3`, `fc505045`, `bc866fc4` set to ended with their schedules ended. Audit event `subscription.subscriptions_merged` recorded. Data matched the merge banner's grouping, so why the owner did not see the banner/button in the UI is still unexplained.


### 2026-11-02 11:13 UTC — commit `cac0461`

- docs: log Blue Taxi subscription merge in PROJECT_CONTEXT


### 2026-11-02 11:13 UTC — pre-push (`main` → origin) @ `cac0461`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 11:16 UTC — commit `3f88bf2`

- fix(customers): list ended/canceled subscriptions as past, not as current cards

- Agent notes: customer Subscriptions page now renders only current (non-ended/canceled) subscriptions as cards; ended/canceled ones appear in a compact visible 'Past subscriptions' list. Completes the Blue Taxi merge from the owner's view (previously the 4 emptied ended subscriptions still showed as cards). tsc clean; tests 393/395 (2 pre-existing failures).


### 2026-11-02 11:16 UTC — commit `e2d50a5`

- docs: log past-subscriptions display fix


### 2026-11-02 11:16 UTC — pre-push (`main` → origin) @ `e2d50a5`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 11:19 UTC — commit `29ac1f5`

- feat(feedback): capture optional company name


### 2026-11-02 11:19 UTC — pre-push (`main` → origin) @ `29ac1f5`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 11:21 UTC — commit `4a42248`

- fix(feedback): require sender name


### 2026-11-02 11:21 UTC — pre-push (`main` → origin) @ `4a42248`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 11:24 UTC — commit `51d6b5d`

- feat(feedback): separate phone and email fields


### 2026-11-02 11:24 UTC — pre-push (`main` → origin) @ `51d6b5d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 11:24 UTC — commit `310cb8f`

- feat(subscriptions): hide ended/canceled subscriptions that hold no services

- Agent notes: added `HIDE_EMPTY_RETIRED_SUBSCRIPTIONS` (lib/domain/canonical-subscription-merge.ts): ended/canceled subscriptions with zero items are excluded from the Subscriptions workspace, the subscription header sibling switcher (current subscription always kept), the customer Subscriptions page and the customer billing workspace layout/billing links. Not deleted: rows stay for audit (merge event, ended schedules). Verified on prod data: 48 subscriptions, 4 hidden (Blue Taxi's merged-away d839fb6d/f24cb5b3/fc505045/bc866fc4), legacy rows unaffected. tsc clean; tests 393/395 (2 pre-existing failures).


### 2026-11-02 11:24 UTC — commit `85ec2e1`

- docs: log hiding of empty retired subscriptions


### 2026-11-02 11:25 UTC — pre-push (`main` → origin) @ `85ec2e1`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 11:38 UTC — commit `0ffa07a`

- fix(billing): keep canonical schedule lines in sync with services; read-only canonical schedule page


- Agent notes: Blue Taxi's merged subscription (60f3967f) showed one EC$300 line on its recurring schedule because the merge moved the services but never refreshed the schedule's stored lines (invoices are always built from the services at issue time, so the 2027-01-27 invoice would have been 5 x 300 regardless). New lib/services/canonical-schedule-line-sync-service.ts rewrites those stored lines from the services; called from merge, add service, end service, rate change, transfer and service pause/resume. Canonical-owned schedules on /admin/recurring-invoices/[id] are now read-only with a link to the subscription Billing tab (the editor's save was always rejected by the canonical ownership guard). Production data fix applied via scripts/sync-canonical-schedule-lines.ts --customer 'Blue Taxi' --apply: schedule 819ddd1a now has 5 lines, 1500.00. Not pushed. tsc clean; tests 393/395 (2 pre-existing failures).


### 2026-11-02 17:24 UTC — commit `ba340c9`

- feat(billing): edit invoice lines of subscription-linked schedules (regroup, must match cycle total)


- Agent notes: subscription-linked recurring schedules are editable again (owner request: one 'Annual GPS tracking x 5' line instead of one per vehicle). Editable: name, notes, payment text, due days, email settings and the invoice lines, provided the lines add up exactly to the subscription's cycle total (lib/domain/canonical-schedule-presentation.ts). Customer, cadence, currency, next issue date, vehicles and rates stay with the subscription. Regrouped lines are marked via RecurringScheduleLineItem.unitLabel = 'grouped' (no schema change); they are used at generation only while they still match the cycle total, otherwise per-service lines are issued, and the line sync no longer overwrites them while valid. Invoice snapshots still record one row per service (linked to the invoice line only when there is a single line). 'Reset to one line per vehicle' button restores derived lines. Not integration-tested against Postgres (no test DB locally); unit tests added, tsc clean, 397/399 (2 pre-existing failures). Not pushed.


### 2026-11-02 21:14 UTC — commit `4410806`

- docs: log canonical schedule line sync and editable linked schedules


### 2026-11-02 21:14 UTC — pre-push (`main` → origin) @ `4410806`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 21:14 UTC — commit `8de940c`

- 改善(billing): streamline subscription billing workflow


### 2026-11-02 21:14 UTC — commit `d18f87e`

- 改善(billing): streamline subscription billing workflow


### 2026-11-02 21:14 UTC — pre-push (`main` → origin) @ `d18f87e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-02 21:30 UTC — commit `05d81b0`

- fix(billing): show saving state and saved confirmation on recurring schedule and invoice forms


- Agent notes: saving an existing recurring schedule or invoice stayed on the same URL with no feedback (router.push to the same path). Both forms now show 'Saving�' on the button and a green 'Changes saved' / 'Invoice saved' confirmation for 6s, and refresh the data. Quote form already had 'Quote saved.'. Other forms (proposal, vendor, etc.) not audited. tsc and eslint clean. Not pushed.


### 2026-11-03 12:30 UTC — commit `01ac46d`

- feat(vehicle): public /vehicle QR landing page with WhatsApp CTA, visit/click tracking and admin QR generator


### 2026-11-03 12:30 UTC — pre-push (`main` → origin) @ `01ac46d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-05 01:01 UTC — commit `b0feb9c`

- feat(service): add 'left in vehicle' tracker disposition for pause and vehicle-sold flows


### 2026-11-05 01:01 UTC — pre-push (`main` → origin) @ `b0feb9c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-05 01:15 UTC — commit `96790ed`

- fix(subscriptions): show active device count


### 2026-11-05 01:15 UTC — pre-push (`main` → origin) @ `96790ed`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-05 01:19 UTC — commit `e575f7b`

- 改善(invoices): refine record payment panel


### 2026-11-05 01:19 UTC — pre-push (`main` → origin) @ `e575f7b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-08 11:36 UTC — commit `d56f06b`

- feat(devices): preserve replacement device SIM


### 2026-11-08 11:36 UTC — pre-push (`main` → origin) @ `d56f06b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-08 11:52 UTC — commit `49a4b58`

- fix(devices): make keep-SIM replacement a straight swap


### 2026-11-08 11:52 UTC — pre-push (`main` → origin) @ `49a4b58`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-08 14:00 UTC — commit `e6c331c`

- feat(invoices): append charges to issued invoices


### 2026-11-08 14:00 UTC — pre-push (`main` → origin) @ `e6c331c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-08 14:05 UTC — commit `b8d8dc9`

- feat(subscriptions): show Stripe / Recurring icon (or dash) beside each subscription


### 2026-11-08 14:05 UTC — commit `7cafafb`

- fix(stripe): record and advance paid renewals for adopted canonical subscriptions (inbound-only)


### 2026-11-08 14:05 UTC — pre-push (`main` → origin) @ `7cafafb`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-08 14:06 UTC - Agent notes for `b8d8dc9` / `7cafafb` (pushed to origin/main)

- `b8d8dc9`: Subscriptions list shows a Stripe icon, a Recurring icon, both (customer with one of each), or a dash (no collection method) beside each customer/subscription name. View-model field `collectionKinds` in `lib/domain/canonical-subscription-workspace.ts`.
- `7cafafb`: Unlocked INBOUND Stripe handling for adopted canonical `stripe_autocharge` subscriptions. Root cause of +Venture ATV's stuck Nov 5 renewal: the canonical execution guard ("disabled in production during Phase 3B2") also rejected inbound events, and the legacy advance skips canonical-linked assignments. New: `lib/services/adopted-stripe-inbound-service.ts` + `lib/domain/adopted-stripe-renewal.ts`; routed from `lib/stripe/webhook-handlers.ts`; daily `backfillRecentPaidStripeInvoices` cron also applies missed paid invoices oldest-first. OUTBOUND Stripe changes remain behind the execution guard.
- Expected after deploy: the next daily cron advances +Venture ATV from Nov 5 to Dec 5; the 4 stuck `customer.subscription.updated` webhook retries should complete. Plastic Solutions renews Nov 9 and is the first live test of the webhook path.
- Not done yet: per-subscription "Collection method" control on the Billing tab (set client to Stripe).

### 2026-11-08 14:08 UTC — commit `9f35c0d`

- refactor(invoices): move record payment and add charges into modals


### 2026-11-08 14:08 UTC — pre-push (`main` → origin) @ `9f35c0d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-08 14:15 UTC — commit `fa2c332`

- Switch an active subscription to Stripe by linking an existing Stripe subscription


### 2026-11-08 14:15 UTC — pre-push (`main` → origin) @ `fa2c332`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

### 2026-11-08 � Agent notes for fa2c332 (switch to Stripe by linking)

- Pushed main 9f35c0d..fa2c332. New: Subscription -> Billing tab "Switch to Stripe" (links an existing Stripe subscription; read-only on Stripe; exact-match reconciliation; ends recurring invoice schedules; sets collectionMethod stripe_autocharge; derives Customer.billingMode).
- Files: lib/domain/canonical-stripe-link.ts, lib/services/canonical-stripe-link-service.ts, canonical/actions.ts (find/link actions), components/admin/canonical-subscription/switch-to-stripe.tsx, billing-settings-modal (no per-customer radios for subscription-managed customers), scripts/sync-customer-billing-mode.ts (dry-run default; NOT yet applied: Canis Moise, Nicholas Benjamin, Louann Thompson would flip stripe_subscription -> manual_legacy).
- Tests: tests/canonical-stripe-link.test.ts. 2 pre-existing failures unchanged (search params normalise; canonical workflow onboarding copy).


### 2026-11-08 14:18 UTC — commit `bd0e647`

- Place subscription collection icons in separate columns


### 2026-11-08 14:18 UTC — pre-push (`main` → origin) @ `bd0e647`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

### 2026-11-08 � Agent notes for bd0e647

- Pushed main fa2c332..bd0e647. Stripe and Recurring collection indicators now occupy separate columns in the subscriptions workspace; unset methods show a dash.
- Unrelated pre-existing modifications remain unstaged: pp/api/integrations/once/sims/route.ts and lib/nce/sim-api.ts.


### 2026-11-08 14:33 UTC — commit `797cf0f`

- Live canary: configurable charge cap and owner-run runner for a single-customer Stripe subscription


### 2026-11-08 14:33 UTC — commit `630997e`

- fix(subscriptions): combine collection method icons

### 2026-11-08 � Agent notes for 797cf0f (live canary: cap setting + owner runner) - NOT pushed

- Live canary charge cap is now CANONICAL_STRIPE_LIVE_CANARY_MAX_RECURRING_AMOUNT (default EC$5.00, hard ceiling EC$100.00); must also be set in Vercel Production because the webhook re-checks it.
- New owner-run runner scripts/canonical-stripe-live-canary.ts (check/convert/prepare/sign/approve/execute/status/finalize/revert/cancel); acts only on the allowlisted subscription. New lib/services/canonical-stripe-canary-collection-service.ts (convert pauses recurring schedules, revert resumes, finalize ends). Run sheet appended to docs/canonical-stripe-live-canary-runbook.md. .canary/ is git-ignored.
- Target: Nicholas Benjamin (customer e63eea04-2fcb-4504-9f1b-1621fb853ce0, subscription 07bbdcbe-e7f4-4947-b4f9-48b7ab56fbd0, 2 x EC$25 monthly, renews 2026-11-21). Nothing has been run against Stripe or production data; canary env vars are NOT set anywhere.
- Heads-up: components/admin/subscriptions-workspace.tsx has uncommitted edits made outside this session (single combined collection column); left untouched.


### 2026-11-08 14:33 UTC — pre-push (`main` → origin) @ `630997e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-08 14:35 UTC — pre-push (`main` → origin) @ `630997e`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

### 2026-11-08 � Agent notes for push of live-canary tooling

- main was already up to date on origin at 630997e; the requested push completed with no additional upload. The live-canary commit 797cf0f is included in the pushed history.
- No canary environment variables were configured and no Stripe or production operation was run.


### 2026-11-08 15:05 UTC — commit `64a3166`

- Owner-only Billing tab screen for the live Stripe canary

### 2026-11-08 � Agent notes: owner-only live-canary screen (committed, NOT pushed)

- Billing tab panel (components/admin/canonical-subscription/stripe-canary-panel.tsx) visible only to the user whose email equals CANONICAL_STRIPE_LIVE_CANARY_OWNER_EMAIL and only on CANONICAL_STRIPE_LIVE_CANARY_SUBSCRIPTION_ID. Actions in app/admin/subscriptions/canonical/stripe-canary-actions.ts (start / finalize / undo); one guarded start step = convert + sign + approve + execute, auto-revert if it fails before approval exists. Shared signer buildSignedCanonicalStripeLiveCanaryAuthorization now used by both screen and scripts/canonical-stripe-live-canary.ts. Revert is refused once a Checkout exists.
- Nothing run against Stripe or production; canary env vars still unset.


### 2026-11-11 10:49 UTC — pre-push (`main` → origin) @ `64a3166`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-11 10:50 UTC — commit `5116c3d`

- fix(admin): nest registration queue under new customer


### 2026-11-11 10:50 UTC — pre-push (`main` → origin) @ `5116c3d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-11 11:15 UTC — commit `80ede06`

- feat(admin): customers list page with slide-over detail panel


### 2026-11-11 11:15 UTC — pre-push (`main` → origin) @ `80ede06`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-13 14:02 UTC — commit `c176dd6`

- feat(admin): view and restore archived customers


### 2026-11-13 14:02 UTC — pre-push (`main` → origin) @ `c176dd6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-13 14:45 UTC — commit `b85a40a`

- feat(billing): collect a Stripe card now and charge on the renewal date
- Agent notes: Billing tab “Collect card on file” sends Stripe Checkout (`mode=subscription`, delayed `billing_cycle_anchor`, `proration_behavior=none`, always collect card). First charge is `nextBillingDate`, not today. Canceled leftover Stripe with $0 invoices starts fresh; live leftover cancel+void only with explicit confirm. Foreign live Stripe subs linked to another TL agreement are blockers. Webhook intercept `tl_provider_mode=card_on_file` before legacy sync. Persist BillingOperation before creating Checkout.


### 2026-11-13 14:45 UTC — pre-push (`main` → origin) @ `b85a40a`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-13 15:44 UTC — commit `c5dd995`

- fix(billing): delay Stripe first charge with trial_end
- Agent notes: Stripe rejects `billing_cycle_anchor` after the next natural monthly date (Dec 14 vs ~Dec 13 from a Nov 13 Checkout). Card-on-file now uses `trial_end` = `nextBillingDate`. Checkout may show $0 / trial until that date; first real charge stays the renewal. Idempotency key bumped to `v2-trial-end` so the failed create is not replayed.


### 2026-11-13 15:44 UTC — pre-push (`main` → origin) @ `c5dd995`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-14 10:14 UTC — commit `1418e16`

- fix(subscriptions): keep the Review step instead of auto-creating the draft
- Agent notes: Continue on Billing reused the same button as Create draft (`type="submit"`) in one click, so the wizard submitted and redirected off Review. New subscription and Add service now advance in `onSubmit` (preventDefault until Review) and remount the confirm button with a distinct key. Unrelated unstaged: `lib/nce/sim-api.ts`, `app/api/integrations/once/sims/route.ts`.


### 2026-11-14 10:14 UTC — pre-push (`main` → origin) @ `1418e16`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `c5dd995..1418e16` to origin/main.


### 2026-11-14 10:26 UTC — commit `6de0f11`

- fix(subscriptions): allow extra unpaid months when aligning a first renewal
- Agent notes: First period may run up to two billing intervals so a start like 2026-02-21 can join a shared renewal on 2027-04-24. Partial-period charges stay capped at one cycle; extra months are unpaid goodwill (choose “No partial-period charge”). Same window applies to “Wrong date?” corrections. Left unstaged: `lib/nce/sim-api.ts`, `app/api/integrations/once/sims/route.ts`.


### 2026-11-14 10:26 UTC — pre-push (`main` → origin) @ `6de0f11`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `1418e16..6de0f11` to origin/main.


### 2026-11-14 11:01 UTC — commit `763140a`

- fix(subscriptions): allow transferring a service that has not started billing
- Agent notes: Mid-cycle add (HU2472 Honda Vezel) was blocked because billing starts at the next renewal. Transfer now cancels an unbilled source (no charge, tracker moves) and starts a successor on the target’s next renewal. Billed transfers are unchanged. Invoices on the source still refuse an early date. Left unstaged: `lib/nce/sim-api.ts`, `app/api/integrations/once/sims/route.ts`.


### 2026-11-14 11:01 UTC — pre-push (`main` → origin) @ `763140a`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `6de0f11..763140a` to origin/main.


### 2026-11-14 11:05 UTC — commit `1f355d3`

- fix(subscriptions): move tracker and SIM with the service on transfer
- Agent notes: Open assignment (device + SIM) now follows every transfer, not only unbilled cancels. A successor that already transferred without hardware can use “Bring tracker and SIM from previous service”. Left unstaged: `lib/nce/sim-api.ts`, `app/api/integrations/once/sims/route.ts`.


### 2026-11-14 11:05 UTC — pre-push (`main` → origin) @ `1f355d3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `763140a..1f355d3` to origin/main.


### 2026-11-14 11:14 UTC — commit `526f19d`

- fix(subscriptions): close emptied agreements instead of leaving them active
- Agent notes: Merge is for same-term subscriptions that still have services. DC Auto’s three Annual GPS tracking rows (renew Feb 23 / Mar 1 / Mar 11) are empty husks after transfers, so merge correctly found nothing. Transferring the last live service now ends the source agreement. Staff can close existing empties from the customer Subscriptions page or the merge screen.


### 2026-11-14 11:14 UTC — pre-push (`main` → origin) @ `526f19d`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `1f355d3..526f19d` to origin/main.


### 2026-11-14 12:31 UTC — commit `64ab961`

- fix(subscriptions): hide ended agreements from the live list
- Agent notes: Ended/canceled husks stay in the database. The main Subscriptions page no longer nests them under a current agreement (DC Auto collapses to DCAT Annual). The detail header hides them behind Show ended agreements / Hide ended agreements. Ended / history filter, customer Past subscriptions, and direct URLs still reach them.


### 2026-11-14 12:31 UTC — pre-push (`main` → origin) @ `64ab961`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `526f19d..64ab961` to origin/main.


### 2026-11-19 00:58 UTC — commit `95534aa`

- feat(customers): keep GPS, portal, contacts, and archive in Customer (New)
- Agent notes: Customer (New) Edit now opens `/admin/customer-new/[id]/edit` for profile (including legal info and invoice Cc/Bcc). GPS, portal users, contacts (now with edit), and archive/delete live on the customer page so staff never go back to the old tabbed editor. Create stays identity + address, with an after-create note. Unrelated billing/reminder working-tree changes were left unstaged.


### 2026-11-19 00:59 UTC — pre-push (`main` → origin) @ `95534aa`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `64ab961..95534aa` to origin/main.


### 2026-11-19 01:02 UTC — commit `0afa70b`

- fix(subscriptions): end transferred-in services before billing starts
- Agent notes: HQ3879 (transferred onto DCAT Annual, billing from May 20, 2027) could not be ended on Nov 18 via Vehicle sold. Ending on or before `billingEffectiveFrom` now cancels as unbilled (same idea as an unbilled transfer). Vehicle sold also closes the assignment so the tracker is actually pooled, and no longer requires Resume first. Left unstaged: billing/reminder and SIM working-tree changes.


### 2026-11-19 01:02 UTC — pre-push (`main` → origin) @ `0afa70b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `95534aa..0afa70b` to origin/main.


### 2026-11-19 01:02 UTC — commit `ffc5244`

- fix(billing): stop scheduled reminders and close unbilled vehicle sales
- Agent notes: Daily due/overdue Email + WhatsApp are off (`SCHEDULED_PAYMENT_REMINDERS_ENABLED`). Cron still runs and returns `disabled: true`. Stripe paid/failed webhooks, payment-received confirmations, decline follow-up, and one-off outstanding nudges stay on. 1NCE SIM list/detail/quota/usage calls use `/v2/sims` with camelCase `pageSize` and duplicate-page protection. Vehicle-sale unbilled cancel shipped earlier in `0afa70b`.


### 2026-11-19 01:04 UTC — pre-push (`main` → origin) @ `ffc5244`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `0afa70b..ffc5244` to origin/main.


### 2026-11-19 01:03 UTC — pre-push (`main` → origin) @ `ffc5244`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `0afa70b..ffc5244` to origin/main.


### 2026-11-19 01:12 UTC — commit `ce041e8`

- feat(customers): put GPS, portal, and contacts on their own tabs
- Agent notes: Customer (New) record tabs are Overview, GPS, Portal, and Contacts (`?tab=`). Overview keeps billing pills, stats, profile, and archive. GPS save returns to the GPS tab. Unrelated subscription-navigation working-tree files were left unstaged.


### 2026-11-19 01:12 UTC — pre-push (`main` → origin) @ `ce041e8`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `ffc5244..ce041e8` to origin/main.


### 2026-11-19 01:28 UTC — commit `6ae7779`

- fix(subscriptions): hide ended services from the live list
- Agent notes: Canceled/ended services (HQ3879 after vehicle sold) drop out of the live service chips and the customer Subscriptions list. They stay on All services → Ended for audit; the service page links there. Direct URLs still open the record.


### 2026-11-19 01:28 UTC — pre-push (`main` → origin) @ `6ae7779`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `ce041e8..6ae7779` to origin/main.


### 2026-11-20 09:53 UTC — commit `dadcc44`

- feat(billing): offer live card-on-file Checkout from the Services draft screen
- Agent notes: Card-billing drafts on Services now render `CollectCardOnFilePanel` (same live Checkout as Billing) instead of “Live Stripe remains default-deny.” First charge stays `nextBillingDate`. Onboarding create and add-service finish with `redirect()` so Review does not hang while `useActionState` flushes the wizard RSC payload; client `window.location.assign` remains a fallback if `{ next }` is returned.


### 2026-11-20 09:53 UTC — pre-push (`main` → origin) @ `dadcc44`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `6ae7779..dadcc44` to origin/main.


### 2026-11-20 10:56 UTC — commit `64e31ce`

- feat(subscriptions): add Collection tab with delayed card-on-file and pay-now
- Agent notes: Card-billing agreements get a Collection tab. Arming sends card-on-file Checkout each day in the 3-day lead window, then a subscription-owned pay-now Checkout on the due date if no card is saved. Completing Checkout ends the program. Daily job rides `/api/cron/billing-whatsapp-reminders` and is not gated on `SCHEDULED_PAYMENT_REMINDERS_ENABLED`. Requires migration `20261120120000_subscription_collection_program`.


### 2026-11-20 10:56 UTC — pre-push (`main` → origin) @ `64e31ce`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `dadcc44..64e31ce` to origin/main.


### 2026-11-20 11:19 UTC — commit `0a9a7a6`

- fix(billing): point collection alerts at Customer billing when this subscription has no open invoices
- Agent notes: The Billing tab review banner links to Customer billing when this subscription has no open invoices. When it does, the banner still says those invoices are listed below.


### 2026-11-20 11:19 UTC — pre-push (`main` → origin) @ `0a9a7a6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `64e31ce..0a9a7a6` to origin/main.


### 2026-11-22 11:17 UTC — commit `b9a6690`

- fix(billing): stop recurring invoices after a customer is past due
- Agent notes: Recurring generation skips (and advances) a cycle when a linked invoice is past due, so missed months are not billed later. Write-off now zeros `amountDue` and records `invoice.written_off`. Applied in production: Canis Moise **TL-INV-100952** (16 Nov, extra $20) written off; **TL-INV-100947** (16 Oct, $20 overdue) remains due. Unrelated `app/register/page.tsx` left unstaged.


### 2026-11-22 11:18 UTC — pre-push (`main` → origin) @ `b9a6690`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `0a9a7a6..b9a6690` to origin/main.


### 2026-11-23 23:48 UTC — commit `d2459d8`

- feat(billing): send pay-now Checkout from Collection
- Agent notes: Collection tab now shows for live canonical invoice clients. **Pay now, then bill monthly** creates Stripe Checkout, emails/WhatsApps the customer, and can void open native invoices. New invoices default `allowOnlinePayment` on. Louann Thompson still needs this sent from production Collection after deploy.


### 2026-11-23 23:48 UTC — commit `86c737b`

- docs: note Collection pay-now send for invoice clients


### 2026-11-23 23:48 UTC — pre-push (`main` → origin) @ `86c737b`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-11-24 09:41 UTC — commit `d5c4a70`

- fix(billing): hold renewal until paid and resume reminder sends
- Agent notes: Recurring calendars stay on the invoiced period until that invoice is fully paid (`awaiting_payment`); they no longer skip-ahead on past-due hold. Daily Email/WhatsApp reminders are on again (`SCHEDULED_PAYMENT_REMINDERS_ENABLED`). Postgres tests share `tests/postgres/integration-db.ts`. Unrelated `app/register/page.tsx` left unstaged. Already-advanced dates (e.g. Illisha King) were not rolled back.


### 2026-11-24 09:41 UTC — pre-push (`main` → origin) @ `d5c4a70`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `86c737b..d5c4a70` to origin/main.


### 2026-11-26 02:32 UTC — commit `8ec7316`

- feat(subscriptions): transfer one service to another customer
- Agent notes: Service page **Transfer to another customer** opens a wizard. Default is a new draft agreement on B (dates/prices still editable). Step 2 can **Add to an existing agreement** of B (joins that renewal; Stripe destinations refused). Tracker `customerId` moves with the service. Same-customer transfer is unchanged. Postgres integration tests not run here (no local DATABASE_URL).


### 2026-11-26 02:32 UTC — commit `b3a975f`

- docs: note service transfer to another customer


### 2026-11-26 02:33 UTC — pre-push (`main` → origin) @ `b3a975f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `d5c4a70..b3a975f` to origin/main.


### 2026-11-27 16:58 UTC — commit `f24e1c3`

- feat(subscriptions): change term and collect the new cycle by card
- Agent notes: Collection **Change term and pay by card** creates a new cadence agreement, transfers live services, optionally voids the old cycle invoice, and sends Stripe pay-now Checkout for the new term. Cadence is never rewritten in place. Pay now on the current agreement still charges the current term. Postgres integration test added; not run here (DATABASE_URL is remote Neon). Unrelated outstanding-invoice reminder edits left unstaged.


### 2026-11-27 16:59 UTC — pre-push (`main` → origin) @ `f24e1c3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `b3a975f..f24e1c3` to origin/main.


### 2026-11-27 18:29 UTC — commit `5b0bebc`

- fix(subscriptions): reuse trackers left on an ended agreement
- Agent notes: Hardware step and Add service now list this customer's installed trackers even when the assignment is still on an ended/canceled service. Assigning them to the new draft reuses that assignment instead of treating it as a conflict. Live services stay exclusive. Unrelated outstanding-invoice reminder edits still unstaged.


### 2026-11-27 18:29 UTC — pre-push (`main` → origin) @ `5b0bebc`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `f24e1c3..5b0bebc` to origin/main.


### 2026-11-28 11:40 UTC — commit `7684244`

- feat(subscriptions): collapse per-service prices when changing term
- Agent notes: Change term and pay by card folds the per-service amount list. It starts closed when there are more than three services. The new cycle total stays visible, and closed fields still submit.


### 2026-11-28 11:40 UTC — pre-push (`main` → origin) @ `7684244`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `5b0bebc..7684244` to origin/main.


### 2026-11-28 12:03 UTC — commit `d623184`

- feat(billing): cancel open Checkout and keep reminder sends from hanging
- Agent notes: Collection **Cancel this link** expires the Stripe session. Card-on-file copy no longer says the link was emailed. Creating Checkout refreshes the Stripe customer email from TL Portal. Reminder dialog returns before page revalidate; SMTP/Twilio calls time out at 8s.


### 2026-11-28 12:03 UTC — pre-push (`main` → origin) @ `d623184`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `7684244..d623184` to origin/main.


### 2026-11-28 12:09 UTC — commit `348c1d6`

- feat(billing): sync Stripe email and phone when a customer is saved
- Agent notes: Customer profile Save copies email, phone, and name onto an existing Stripe customer. It does not create Stripe customers. TL Portal still saves if Stripe is down. Open Checkout links keep the old email until canceled.


### 2026-11-28 12:09 UTC — pre-push (`main` → origin) @ `348c1d6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `d623184..348c1d6` to origin/main.


### 2026-11-29 11:48 UTC — commit `92ac7a3`

- fix(ci): make PostgreSQL foundation validation pass
- Agent notes: Hardware replacement unlinks the old tracker SIM before assigning it so PostgreSQL unique `Device.simCardId` holds. Asset-loss fixture now bills from 2026-10-01. Collection term-retarget keeps fold-up prices without `<details>`. Checkout/setup-node bumped off Node 20. Postgres suite not run here (no local Docker).


### 2026-11-29 11:48 UTC — pre-push (`main` → origin) @ `92ac7a3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `348c1d6..92ac7a3` to origin/main.


### 2026-11-29 11:53 UTC — commit `5c004ed`

- fix(billing): infer schedule billing anchors for automatic migration
- Agent notes: Manual schedule proposals now get `billingAnchorDate` one interval before next issue so automatic migration can select them. Automatic-migration test seeds catalog prices and cleans leftover fixtures. Integration cleanup deletes pilot activations instead of nulling both source FKs.


### 2026-11-29 11:53 UTC — pre-push (`main` → origin) @ `5c004ed`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `92ac7a3..5c004ed` to origin/main.


### 2026-11-30 15:41 UTC — commit `e07cef7`

- fix(register): hide plan prices on the public subscription dropdown
- Agent notes: Public `/register` dropdown lists term only (1/3/4/6/12 months). Admin still shows XCD amounts.


### 2026-11-30 15:41 UTC — pre-push (`main` → origin) @ `e07cef7`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `5c004ed..e07cef7` to origin/main.


### 2026-11-30 16:44 UTC — commit `5690be2`

- fix(admin): show registration requests as cards on small screens
- Agent notes: Below `md`, `/admin/registration-requests` lists each request as a card (name, wrapping email, status, time, duplicate flag, Open). The table remains from `md` up and can scroll sideways.


### 2026-11-30 16:45 UTC — pre-push (`main` → origin) @ `5690be2`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `e07cef7..5690be2` to origin/main.


### 2026-11-30 21:44 UTC — commit `5b5ea98`

- feat(subscriptions): allow draft start dates until install
- Agent notes: New-subscription Customize can check “Set start date after install” so a draft saves with hardware and no commercial dates. Start date is required before activation or card collection; the draft checklist/Billing tab is the first-time setter. Unscheduled rates use a 1970-01-01 placeholder that is rewritten when dates are saved.


### 2026-11-30 21:44 UTC — pre-push (`main` → origin) @ `5b5ea98`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `5690be2..5b5ea98` to origin/main.


### 2026-11-30 22:25 UTC — commit `5b46101`

- fix(devices): keep internal, demo, and personal units out of assignment
- Agent notes: Internal demo, field-test, and personal devices are no longer “ready to assign”, are omitted from stock/replacement pickers, and assignment/replacement/onboarding actions reject them. Existing customer assignments can be unassigned; reclassify to Production first to put a unit into the customer fleet.


### 2026-11-30 22:25 UTC — pre-push (`main` → origin) @ `5b46101`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `5b5ea98..5b46101` to origin/main.


### 2026-11-30 22:28 UTC — commit `9e7b697`

- fix(subscriptions): restore card-on-file timestamp after start-date change
- Agent notes: Restored `now` in card-on-file Checkout completion so TypeScript passes. The start-date checkbox is a green “Set start date after install” row on Customize, above the date fields.


### 2026-11-30 22:28 UTC — pre-push (`main` → origin) @ `9e7b697`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `5b46101..9e7b697` to origin/main.


### 2026-12-02 20:36 UTC — commit `6e935da`

- fix(subscriptions): hide ended subscriptions from the working list
- Agent notes: The Subscriptions working list and Total subscriptions count omit ended and canceled records. They stay available under Status → Ended / history. A customer with a current subscription still shows only that current row.


### 2026-12-02 20:36 UTC — pre-push (`main` → origin) @ `6e935da`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `9e7b697..6e935da` to origin/main.


### 2026-12-03 10:52 UTC — commit `2895bc6`

- feat(subscriptions): assign a tracker when a service has none
- Agent notes: A service with no tracker offers Assign tracker (under Tracker and as the primary quick action) instead of a disabled Replace tracker. Staff pick stock or a tracker already installed for that customer and not on a live service; the SIM comes with it. Price and billing dates are unchanged. The services-list menu links to the service page when the row has no device.


### 2026-12-03 10:52 UTC — pre-push (`main` → origin) @ `2895bc6`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `6e935da..2895bc6` to origin/main.


### 2026-12-03 10:59 UTC — commit `204f708`

- feat(billing): set linked Stripe quantity from subscription services
- Agent notes: A linked card subscription can Review & update Stripe so quantity matches this agreement's billable services. The update is that Stripe subscription only, with no proration, so the next invoice changes and a charge already taken is left as it is. The nightly quantity check reads each linked subscription. Collecting a new card still requires an explicit cancel when a live Stripe subscription remains.


### 2026-12-03 11:00 UTC — pre-push (`main` → origin) @ `204f708`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `2895bc6..204f708` to origin/main.


### 2026-12-03 11:15 UTC — commit `fd2dcb8`

- fix(tests): activate tracker fixtures before the subscription renewal
- Agent notes: PostgreSQL foundation validation failed because the tracker-assignment tests activated a service on 2026-12-02 while the shared monthly fixture's next renewal is 2026-11-01. Draft creation threw STALE_RENEWAL_DATE before a tracker was assigned. Those fixtures now use 2026-10-15, which is on or before that renewal and after the existing install date of 2026-10-01.


### 2026-12-03 11:16 UTC — pre-push (`main` → origin) @ `fd2dcb8`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `204f708..fd2dcb8` to origin/main.


### 2026-12-07 10:16 UTC — commit `faeec0f`

- feat(subscriptions): let staff rename a live service
- Agent notes: Staff can rename a live canonical service. Invoices already issued keep the name they were issued with; later invoices use the new name. An ended service stays as it was.


### 2026-12-07 10:16 UTC — commit `81e17c7`

- feat(messages): preview quick-send copy before it goes out
- Agent notes: Quick send shows the composed email, SMS, or WhatsApp message before it is sent. Payment-link and payment-declined previews use the approved wording, and a live Twilio Content template when that API responds. A pay link that is not a full https URL is flagged.


### 2026-12-07 10:16 UTC — pre-push (`main` → origin) @ `81e17c7`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `fd2dcb8..81e17c7` to origin/main.


### 2026-12-07 10:27 UTC — commit `8ca2dad`

- fix(registration): show request times in the portal timezone
- Agent notes: Registration request times were formatted on the Vercel server, which uses UTC, so a 6:00 AM Atlantic submission showed as 10:00 AM. The list and detail pages now format those times in the portal timezone.


### 2026-12-07 10:27 UTC — pre-push (`main` → origin) @ `8ca2dad`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `81e17c7..8ca2dad` to origin/main.


### 2026-12-07 10:44 UTC — commit `bbefbd1`

- feat(customers): prefill portal users and save registration contacts
- Agent notes: The portal user form can copy the customer profile into name, email, and phone, and builds a Traqcare username from the first initial plus last name. Registration additional users are separate rows (name, email, WhatsApp number, optional role) and are created as customer contacts when the request is approved.


### 2026-12-07 10:44 UTC — pre-push (`main` → origin) @ `bbefbd1`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `8ca2dad..bbefbd1` to origin/main.


### 2026-12-07 10:50 UTC — commit `f45515f`

- feat(portal): let staff show a password while typing
- Agent notes: The Traqcare password field on add and edit portal user forms has a Show button. It reveals the characters being typed and switches back to Hide without clearing the value.


### 2026-12-07 10:50 UTC — pre-push (`main` → origin) @ `f45515f`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `bbefbd1..f45515f` to origin/main.


### 2026-12-07 10:52 UTC — commit `e4b4741`

- feat(portal): copy a chosen contact into a new portal user
- Agent notes: Copy contact details fills a new portal user from the customer profile or a saved contact. One person copies immediately. Several people open a list, with the profile marked Main. The username is still the first initial plus last name.


### 2026-12-07 10:52 UTC — pre-push (`main` → origin) @ `e4b4741`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `f45515f..e4b4741` to origin/main.


### 2026-12-07 10:58 UTC — commit `01b0eb5`

- fix(portal): keep long emails from covering the phone
- Agent notes: A portal user's email now uses the full width of the card and wraps when it is long. The phone number is on the line below, so the two no longer overlap. Username and password stay side by side.


### 2026-12-07 10:58 UTC — pre-push (`main` → origin) @ `01b0eb5`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `e4b4741..01b0eb5` to origin/main.


### 2026-12-07 12:09 UTC — commit `01f5b91`

- docs: keep a sample of the future work queue
- Agent notes: Staff-only sample of a future work queue, saved at `docs/future-work-ticketing-preview.html`. It is not wired into the app. The page shows the queue, a ticket, a new request, the customer Work tab, and the device strip.


### 2026-12-07 12:09 UTC — pre-push (`main` → origin) @ `01f5b91`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).
- Pushed `01b0eb5..01f5b91` to origin/main.


### 2026-12-07 23:32 UTC — commit `ab15c35`

- feat(subscriptions): clearer collection statuses and a stop for automatic pay-now links


### 2026-12-07 23:32 UTC — pre-push (`main` → origin) @ `ab15c35`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


- Agent notes (ab15c35): Subscriptions list now shows specific collection statuses (Ready to schedule, Scheduled, Awaiting card, Awaiting payment, Payment retrying, Payment failed, Overdue, Provider issue); "Armed" renamed to "Scheduled" in all staff-facing text. New filters: Waiting on customer, Scheduled.
- Agent notes (ab15c35): Expired or staff-canceled Checkout links (SESSION_EXPIRED, STAFF_CANCELED), and failures superseded by a later completed operation, no longer count as a provider alert.
- Agent notes (ab15c35): Automatic pay-now links now stop the day after first charge date + subscription grace days. Safeguard: only programs with a first charge date on or after 2026-12-08 (COLLECTION_SEND_CUTOFF_EFFECTIVE_FROM); earlier programs keep daily sends. Grace 0 still sends on the first charge date. No schema change, no cron change.
- Agent notes (ab15c35): Pushed `01f5b91..ab15c35` to origin/main. Assumes Stripe past_due = retrying and unpaid/canceled = retries finished; verify against Stripe retry settings. Not changed: customer detail pages still use their own attention wording.

### 2026-12-08 00:05 UTC — commit `3104639`

- feat(subscriptions): open the list on problems, then the next bill date

- Agent notes (3104639): The subscriptions list now opens with every customer who is not Active, soonest next bill date first, then Active customers the same way. Same date breaks by customer name. A customer with one non-Active subscription stays in the top band. Ended records stay on Ended / history. Column headers still sort by that column; a blank URL is this default, and Customer A–Z is `?sort=customer`.


### 2026-12-08 00:06 UTC — pre-push (`main` → origin) @ `3104639`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

- Agent notes (3104639): Pushed `ab15c35..3104639` to origin/main.


### 2026-12-09 21:28 UTC — commit `9a09e8c`

- feat(subscriptions): recreate a voided card agreement without charging

- Agent notes (9a09e8c): Collection shows Recreate subscription when a card is on file and Stripe is not still retrying. The six-step wizard is prefilled. Confirming Review creates a draft, moves kept trackers, ends removed services, expires the old Checkout link, and retires the old agreement. Nothing is charged. Stripe statuses incomplete, active, trialing, past_due, and unpaid are refused. A double submit returns the same new agreement.


### 2026-12-09 21:29 UTC — commit `3f9178c`

- docs: record the recreate subscription commit

- Agent notes (3f9178c): Log entry only, for `9a09e8c`.


### 2026-12-09 21:29 UTC — pre-push (`main` → origin) @ `3f9178c`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

- Agent notes (3f9178c): Pushed `3104639..3f9178c` to origin/main.


### 2026-12-09 21:46 UTC — commit `20d2311`

- fix(subscriptions): recreate an agreement that already has an invoice

- Agent notes (20d2311): Review no longer refuses when a kept or removed service already has an invoice and the new agreement starts on or before billing started. Those services are closed and the invoice stays on the old agreement. Review counts a tracker already on a kept service, and card billing says to send Checkout from Collection.


### 2026-12-09 21:47 UTC — commit `8e01f05`

- docs: record the recreate invoice close fix

- Agent notes (8e01f05): Log entry only, for `20d2311`.


### 2026-12-09 21:47 UTC — pre-push (`main` → origin) @ `8e01f05`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

- Agent notes (8e01f05): Pushed `3f9178c..8e01f05` to origin/main.


### 2026-12-09 21:53 UTC — commit `d62fbf1`

- fix(subscriptions): let the recreate invoice close pass the production type check

- Agent notes (d62fbf1): `8e01f05` failed production typecheck, so the invoice-close fix never went live. This narrows the normal end-service result so the build can deploy `20d2311`.


### 2026-12-09 21:53 UTC — pre-push (`main` → origin) @ `d62fbf1`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

- Agent notes (d62fbf1): Pushed `8e01f05..d62fbf1` to origin/main. The previous production deploy of `8e01f05` failed typecheck.


### 2026-12-17 11:16 UTC — commit `ba22aa0`

- feat(subscriptions): show expected and collected revenue by month

- Agent notes (ba22aa0): New Subscriptions page at `/admin/subscriptions/projection`. Each month shows the renewal that falls in it and what has been collected against that charge. December splits collected, still to bill, and outstanding. Later months leave collected blank. A legacy card subscription is left out of the forward schedule when a canonical agreement already bills that customer on the same cadence. Linked from the Subscriptions submenu, the subscriptions list, and Reports.


### 2026-12-17 11:17 UTC — commit `934e0f3`

- docs: record the subscription projection

- Agent notes (934e0f3): Log entry only, for `ba22aa0`.


### 2026-12-17 11:17 UTC — pre-push (`main` → origin) @ `934e0f3`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).

- Agent notes (934e0f3): Pushed `d62fbf1..934e0f3` to origin/main.


### 2026-12-30 14:42 UTC — commit `f3cbfad`

- fix(subscriptions): record a pay-now payment so the renewal date moves immediately


### 2026-12-30 14:42 UTC — pre-push (`main` → origin) @ `f3cbfad`

- Hook runs before upload; if the push fails, this entry still exists (edit or add a follow-up note).


### 2026-12-31 21:00 UTC — commit `8360a8f`

- feat(subscriptions): support 10-month billing terms

- Agent notes (8360a8f): Added 10-month as a supported billing term for Autozone's renewal. Database checks, validation, labels, catalog default EC$300, and Stripe month intervals now include 10. Production migration `20261231170000_ten_month_canonical_terms` was applied. Autozone is still on the 4-month agreement with unpaid TL-INV-100997; `scripts/renew-autozone-ten-month.ts` is dry-run until after deploy. Left uncommitted: outstanding-invoice reminder files.


### 2026-12-31 21:00 UTC — commit `9aa3f7c`

- docs: record the 10-month billing commit

- Agent notes (9aa3f7c): Log entry only, for `8360a8f`.


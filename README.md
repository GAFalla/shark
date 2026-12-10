# shark

A SvelteKit app (Svelte 5, TypeScript) with Tailwind CSS, Drizzle ORM on Postgres, Better Auth, Paraglide i18n, and Storybook.

## Setup

Requires Node 24, pnpm, and Docker for the database and mail catcher. The Node version is set in `.nvmrc`, which CI also reads; with nvm, run `nvm use` in the project folder. To move to a newer Node, change `.nvmrc`, the `engines` entry in `package.json` and the major version of `@types/node` together.

```sh
pnpm install     # also generates the files lint and type-check need
pnpm bootstrap   # creates .env, starts Postgres and the mail catcher, applies migrations
pnpm db:seed     # optional: sample people, workspaces and notes to try the app with
pnpm dev
```

`pnpm db:seed` makes four people whose password is `seed-password`: `ada@seed.example` owns two workspaces, `grace@seed.example` is an admin and staff, `alan@seed.example` a member, and `katherine@seed.example` has an invitation waiting. Running it again starts them afresh; it touches nothing else, and refuses a database that is not on this machine.

To start the whole local database again, `pnpm db:reset` deletes it, creates it empty, applies the migrations and seeds it, after asking. `--empty` leaves out the sample data. It only touches the app's database on this machine: the end-to-end tests' database and the mail catcher are left alone, and a running `pnpm dev` reconnects by itself.

`pnpm bootstrap` is safe to run again. It keeps an existing `.env` and lists any settings it lacks that `.env.example` has, which is how you find out about a setting added since you last pulled.

## Scripts

| Command                        | What it does                                              |
| ------------------------------ | --------------------------------------------------------- |
| `pnpm bootstrap`               | Get a fresh clone ready to run (see Setup)                |
| `pnpm dev`                     | Start the dev server                                      |
| `pnpm build`                   | Production build (Node adapter), output in `build/`       |
| `pnpm build:analyze`           | Build, then serve Vite DevTools to inspect the bundle     |
| `pnpm preview`                 | Serve the production build                                |
| `pnpm check`                   | Type-check with `svelte-check`                            |
| `pnpm lint`                    | Prettier and ESLint                                       |
| `pnpm format`                  | Format with Prettier                                      |
| `pnpm test:unit`               | Vitest (server, browser component, and Storybook tests)   |
| `pnpm test:db`                 | Store adapters against Postgres (needs `pnpm db:start`)   |
| `pnpm test:e2e`                | Playwright end-to-end tests against the production build  |
| `pnpm storybook`               | Storybook on http://localhost:6006                        |
| `pnpm db:start`                | Start Postgres and the mail catcher in the background     |
| `pnpm db:stop`                 | Stop them; the data is kept                               |
| `pnpm db:generate`             | Write a migration for changes made to the schema          |
| `pnpm db:migrate`              | Apply migrations that the database has not had yet        |
| `pnpm db:studio`               | Open Drizzle Studio                                       |
| `pnpm db:seed`                 | Sample people, workspaces and notes (see Setup)           |
| `pnpm db:reset`                | Start the local database again: empty, migrated, seeded   |
| `pnpm auth:schema`             | Regenerate `src/lib/server/db/auth.schema.ts`             |
| `pnpm auth:make-staff <email>` | Make an existing account staff (runs the app)             |
| `pnpm outbox:failed`           | List what the outbox gave up on, or is still retrying     |
| `pnpm outbox:retry <id>…`      | Put failed deliveries back in the queue (`--all` for all) |
| `pnpm ui:catalog`              | Refresh the shadcn-svelte component list in `AGENTS.md`   |
| `pnpm make:feature <f> <E>`    | Start a server feature (see Architecture in `AGENTS.md`)  |
| `pnpm make:command <f> <name>` | Add a command to a feature, plugged into its `index.ts`   |
| `pnpm make:query <f> <name>`   | Add a query to a feature, plugged into its `index.ts`     |

## Email

The app sends email over SMTP, set by `SMTP_URL` and `EMAIL_FROM`. `src/lib/server/email.ts` is the one place that sends. Each email goes as plain text and as HTML made from the same words (`src/lib/server/emails/`), in the reader's language; the Emails stories in Storybook show how each looks.

Emails that follow from something a person did, such as an invitation, go through the **outbox**: the event is saved with the change, and a worker in the server sends the email afterwards, retrying for about two hours if the provider is down. If it gives up, or the provider refuses the address, the invitation is marked as not delivered and the inviter is emailed. Deliveries that failed are kept for 30 days in the `outbox_delivery` table, with their last error: `pnpm outbox:failed` lists them, and `pnpm outbox:retry <id>` (or `--all`) puts them back in the queue once the cause is fixed. Both use `DATABASE_URL`, so run them with production's to look after production. See "Events and the outbox" in `AGENTS.md`.

- **Locally**, `pnpm db:start` also runs a mail catcher. Nothing leaves your machine: read every email the app sends at http://localhost:8125. The end-to-end tests read them from there too.
- **In production**, point `SMTP_URL` at your email provider (`smtp://user:password@host:587`) and set `EMAIL_FROM` to an address on a domain you have verified with them. Any provider that offers SMTP works, and changing provider needs no code change.

## Database changes

The database is only ever changed through migrations, the SQL files in `drizzle/`. They are committed, and each database records which ones it has had.

1. Edit the schema in `src/lib/server/db/app.schema.ts`. For Better Auth's tables, change `src/lib/server/auth.ts` and run `pnpm auth:schema`.
2. Run `pnpm db:generate` to write the migration, and read the SQL it produced.
3. Run `pnpm db:migrate` to apply it locally.
4. Commit the schema and the migration together.

Never edit a migration that has been merged; write a new one. CI fails if the schema and the migrations disagree. A deployment must run `pnpm db:migrate` before the new version starts.

## Deploying

Where and how an app built on this is hosted is decided per project. Whatever the host, the build is a Node server: `pnpm build` writes it to `build/`, and `node build` starts it.

**As a container image.** Most hosts run one. The `Dockerfile` builds an image of the server (about 260 MB) that runs as an unprivileged user, listens on port 3000 and carries `drizzle/`, so it applies the migrations when it starts. No settings go into the image; give them when it runs:

```sh
docker build -t shark .
docker run -p 3000:3000 -e DATABASE_URL=… -e ORIGIN=https://app.example.com -e BETTER_AUTH_SECRET=… -e SMTP_URL=… -e EMAIL_FROM=… shark
```

With `--env-file`, write the values without quotes: Docker keeps them, unlike `.env` files read by Node. To try the image against the local database, add `--network host` and use `localhost` addresses. CI builds the image on every pull request and checks that it starts. Dependabot proposes updates to the Node image it is built on.

**What the server does for you**

- **Applies migrations when it starts**, before it answers any request, so new code never runs against an old schema. Several instances starting at once take turns. The migrations are read from `drizzle/` in the folder the server starts in, so ship `drizzle/` beside `build/`.
- **Answers `GET /health`** with 200 when it and its database are up, and 503 when the database cannot be reached. Point the host's health check at it.
- **Sends security headers** on every response, including a Content Security Policy that only lets pages load scripts, styles, fonts and images from the app itself. Over HTTPS it also tells browsers to refuse plain HTTP for the host. The policy is set in `vite.config.ts`, the other headers in `src/lib/server/security-headers.ts`.
- **Delivers events in the background**: the outbox worker starts with the server and works through the emails and other reactions that changes recorded. Several instances can run it at once.
- **Logs JSON lines to standard output**: the server starting and stopping, one line per request (route, status, duration, user id, never the address's query string) and anything that failed. Every line of a request carries its id, which the response also sends as `x-request-id`. `LOG_LEVEL` sets how much. An unexpected error is logged with a short reference, such as `K7Q2-M9XD`, which the error page shows the visitor so they can quote it. See Logging in AGENTS.md.
- **Sends traces and metrics when asked**: with `OTEL_EXPORTER_OTLP_ENDPOINT` set, spans for each request, remote function and outbox delivery go to that OpenTelemetry collector (most monitoring services take OTLP), and so, once a minute, do request counts and durations by route and the outbox's deliveries and lag. Alert on `app.outbox.lag`, which grows when emails and other reactions stop going out. Without it, both are off. See Tracing and Metrics in AGENTS.md.
- **Shuts down cleanly** when the host sends SIGTERM: it finishes the requests in progress and the outbox's current round, closes its database connections and exits.

**What each deployment must supply**

| Setting                       | Notes                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                | The production database. Back it up; nothing here does. Its user runs the migrations, so it must own the tables and be able to create the role `shark_app` that the app's queries run as (row-level security), or have a database administrator create that role (`NOLOGIN`) and grant it to the user.                                                                                                     |
| `ORIGIN`                      | The public address, such as `https://app.example.com`. Links in emails and the origin checks use it.                                                                                                                                                                                                                                                                                                       |
| `BETTER_AUTH_SECRET`          | A new random value of at least 32 characters, never the one from your `.env`. Changing it signs everyone out.                                                                                                                                                                                                                                                                                              |
| `SMTP_URL`, `EMAIL_FROM`      | Your email provider's SMTP details, and a sender on a domain you have verified with them. See Email.                                                                                                                                                                                                                                                                                                       |
| `ADDRESS_HEADER`, `XFF_DEPTH` | Only behind a reverse proxy or load balancer, which most hosts use. Without them every visitor shares one sign-in rate limit. See Access and sign-in.                                                                                                                                                                                                                                                      |
| `PORT`, `HOST`                | Where the server listens. Many hosts set `PORT` themselves.                                                                                                                                                                                                                                                                                                                                                |
| `LOG_LEVEL`                   | Optional: `error`, `warn`, `info` (the default), `debug` or `silent`.                                                                                                                                                                                                                                                                                                                                      |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Optional: an OpenTelemetry collector taking OTLP over HTTP, for traces and metrics. With it, `OTEL_EXPORTER_OTLP_HEADERS` (such as an API key) and `OTEL_SERVICE_NAME` (default `shark`). `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` and `OTEL_EXPORTER_OTLP_METRICS_ENDPOINT` send one of them somewhere else, and `OTEL_METRIC_EXPORT_INTERVAL` sets how often metrics go, in milliseconds (default a minute). |

Then make the first staff member: sign up through the app, and run `pnpm auth:make-staff <email>` with `DATABASE_URL` pointing at production.

## CI

Every push to `main` and every pull request runs `.github/workflows/ci.yml` on GitHub Actions, as five jobs in parallel:

- **Lint and type-check**: build, `pnpm lint`, a check that the migrations match the schema, `pnpm check`
- **Unit, component and story tests**: `pnpm test:unit`
- **Database tests**: `pnpm test:db` against a throwaway Postgres database, after `pnpm db:migrate`
- **End-to-end tests**: Playwright against a throwaway Postgres database, with the report uploaded as an artifact
- **Container image**: builds the `Dockerfile`, starts the image against a throwaway Postgres database, and waits for `/health`

## Dependency updates

Dependabot (`.github/dependabot.yml`) opens pull requests every Monday: one for the GitHub Actions used in CI, one for the Node image in the `Dockerfile`, one grouping the minor and patch updates to npm packages, and one for each major update. CI runs on each, so merge the ones that pass and read the release notes for the majors.

## End-to-end tests

`pnpm test:e2e` builds the app and runs the `*.e2e.ts` files against the production server. It needs the database and mail catcher running (`pnpm db:start`).

The tests use a database of their own on the same server: the app's database name with `_e2e` after it (`local_e2e`), created the first time they run, with the migrations applied by the test server as a deployment would. So `pnpm dev` and the tests can run at once without sharing rows, and the dev server's outbox never handles the tests' events. To start the test database afresh, drop it; the next run creates it again.

- **Import `test` and `expect` from `playwright/fixtures.ts`**, not from `@playwright/test`. That gives each test its own client address, so the sign-in rate limit never carries over from one test to another.
- **Tests start signed in** as a shared account that `playwright/auth.setup.ts` creates once per run. Do not sign that account out or change it; a test that needs to do either creates its own.
- **For a signed-out visitor**, add `test.use({ storageState: signedOut })`.
- **To create an account in a test**, use `signUpAndConfirm`, which follows the link in the confirmation email. `linkFromEmail` reads the link from any other email.
- **Tests must not depend on each other.** They run in parallel and in any order.
- **Each test has a minute, and each check that waits 10 seconds** (`playwright.config.ts`). The longest flows take about 20 seconds when the tests run side by side; one that needs more than a minute is doing too much, so split it rather than raise the limit.

## UI

Components come from [shadcn-svelte](https://shadcn-svelte.com) and live in `src/lib/components/ui/` as source you own. Design tokens (colours, radius, font) are CSS variables in `src/routes/layout.css`.

```sh
pnpm dlx shadcn-svelte@latest add <name>   # add a component
pnpm storybook                             # browse components and the design rules
```

Each component has a story in `src/stories/`, and the stories run as tests under `pnpm test:unit`. `pnpm lint` enforces the design rules; they are written out in `AGENTS.md` and on the "Design rules" page in Storybook.

## Layout

- `src/routes/` — pages and layouts
- `src/lib/components/ui/` — UI components
- `src/stories/` — component stories and design docs
- `src/lib/components/auth/` — sign-in and sign-up forms
- `src/lib/components/app/` — the app shell: sidebar, account menu, top bar and page frame
- `src/routes/(public)/` — the only pages a signed-out visitor can open
- `src/routes/(open)/` — endpoints that links in emails lead to, open whether signed in or not
- `src/routes/(app)/` — signed-in pages, shown inside the app shell
- `src/routes/(staff)/` — pages only staff can open
- `src/lib/auth.remote.ts` — server functions for sign-in, sign-up and sign-out
- `src/lib/server/` — server-only code: database (`db/`), auth (`auth.ts`), email (`email.ts`), the access wrappers for remote functions (`access.ts`), the outbox (`outbox/`) and the list of who reacts to which event (`event-handlers.ts`), and one folder per feature laid out as described under "Architecture" in `AGENTS.md` (`notes/`, `workspaces/`, `audit/`, `accounts/`)
- `src/hooks.server.ts` — session lookup and the route guard
- `src/env.ts` — declared environment variables
- `playwright/` — shared setup for the end-to-end tests; the tests themselves sit next to the routes as `*.e2e.ts`
- `drizzle/` — database migrations, generated by `pnpm db:generate`
- `src/routes/+error.svelte` — the error page
- `messages/` — translation messages, compiled by Paraglide into `src/lib/paraglide/`

## Access and sign-in

The app is private by default: every page needs a session unless it is in `src/routes/(public)/`, pages in `src/routes/(staff)/` are for staff only, pages in `src/routes/(app)/` need the permission listed for them, and every server function declares whether it is public, private or staff-only. The rules are written out under "Access rules" in `AGENTS.md`, and `pnpm lint` enforces the one for server functions.

New accounts must confirm their email address before they can sign in: sign-up sends a link, and following it confirms the address and signs the person in. "Forgot password?" on the sign-in page sends a link to set a new one, which also ends that account's other sessions. Neither form reveals whether an address has an account.

Every user works in a **workspace** (an _organization_ in Better Auth's organization plugin and in the database). Each new user gets one of their own, "<Name>'s workspace", on their first visit, with themselves as its owner; members have the role `owner`, `admin` or `member` there. Data that belongs to a workspace is visible to everyone in it, and to no one else: besides each query's own filter, Postgres row-level security refuses any query that has not said which workspace it works in. People can create more workspaces and move between them with the switcher at the top of the sidebar; set `usersMayCreateWorkspaces` in `src/lib/server/workspaces/domain/workspace-policy.ts` to `false` for an app whose workspaces are made some other way.

What each role may do is a list of permissions in `src/lib/server/shared/permissions.ts`: owners everything, admins everything but delete the workspace, members use it.

Owners and admins invite people from the **Members** page, by email address and with a role. The email links to the invitation; someone without an account signs up with that address and finds the invitation on their home page. The same page lets them change roles and remove people. Only owners can make someone an owner or change an owner, and a workspace always keeps at least one. Anyone can leave a workspace from the switcher, unless they are its last owner or it is their only workspace.

Owners and admins see the workspace's **Activity**: who invited, joined, left, was removed or changed role, and when. It is an audit log (`src/lib/server/audit/`) made from the events the changes record, so it keeps people's names as they were and is never edited.

People manage their own account from **Account** in the account menu: their name, email address (changed only after a link to the current address approves it and one to the new address confirms it) and password (changing it signs out their other devices). They can delete their account with their password, unless they are the only owner of a workspace that has other people in it; workspaces with nobody else in them are deleted with it, and the others' activity notes that they left.

Separately, **staff** are the people who run the app, across every workspace: users with Better Auth's site-wide `admin` role. Nobody can promote themselves, so make the first staff member with `pnpm auth:make-staff <email>` after that person has signed up.

Staff have an area of their own, which they toggle in and out of with the "Staff area" button in the top bar. The sidebar stays the workspace's; the staff pages say that they cover every workspace and list each other. There staff find anyone's account on the **Users** page (`/staff/users`), by name or email address, with their workspaces and whether they have confirmed their address. They can ban someone, with a reason only staff see: the person is signed out everywhere and told their account is suspended when they try to sign in, until staff unban them. Their workspaces and what they wrote stay. Staff cannot ban themselves or other staff, so no one staff account can lock out the rest; take someone's staff role away in the database first. The feature is `src/lib/server/users/`.

The notes pages (`/notes` and `/staff/notes`) are a worked example of rows that belong to a workspace, of permissions and a rule about who may change them (the author, or anyone whose role may delete any note), and of a staff-only view. Copy the pattern from `src/lib/server/notes/`, then delete the example: that folder, `src/routes/(app)/notes/`, `src/routes/(staff)/staff/notes/`, the `note` permissions in `src/lib/server/shared/permissions.ts` and its entry in `src/lib/server/page-permissions.ts`, their entries in the sidebar (`src/lib/components/app/app-shell.svelte`) and the staff area's links (`src/routes/(staff)/+layout.svelte`), and the `note` table in `src/lib/server/db/app.schema.ts`.

Sign-in and sign-up are each limited to 5 attempts a minute per client address. The limits are set in `src/lib/server/auth.ts`, are off in `pnpm dev`, and are counted in Postgres (the `rate_limit` table), so they survive a restart and every server shares them.

**Behind a reverse proxy, set `ADDRESS_HEADER`** (and `XFF_DEPTH` where it applies) as described in the [Node adapter docs](https://svelte.dev/docs/kit/adapter-node#Environment-variables). Without it, every visitor appears to come from the proxy's address and shares one limit, so a few failed sign-ins lock everyone out for a minute.

## Recreating the scaffold

This project was generated with:

```sh
pnpm dlx sv@1.7.1 create --template minimal --types ts --add prettier eslint vitest="usages:unit,component" playwright="demo:no" tailwindcss="plugins:none" enhanced-img devtools="plugins:rolldown,vite,vitest,oxc" drizzle="database:postgresql+postgresql:postgres.js+docker:yes" sveltekit-adapter="adapter:node" paraglide="languageTags:en+demo:no" storybook experimental="features:async,remoteFunctions" ai-tools="ide:claude-code+delivery:tools+tools:mcp,svelte-code-writer,svelte-core-bestpractices,svelte-file-editor+mcpSetup:local+agentsMd:yes+optInSkills:none" better-auth="demo:none" --install pnpm shark
```

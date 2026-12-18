## Project Configuration

- **Language**: TypeScript
- **Package Manager**: pnpm
- **Linting**: `pnpm lint:quick` while working, `pnpm lint` before a commit. The quick one remembers its results and checks only files that changed, so it takes seconds, but it misses a problem that a change in one file causes in another. The full one takes minutes, because TypeScript works the whole project out again for each `.svelte` file. Do not add `--concurrency`: measured on 12 cores, it made lint slower.
- **Add-ons**: prettier, eslint, vitest, playwright, tailwindcss, enhanced-img, devtools, drizzle, sveltekit-adapter, paraglide, storybook, experimental, ai-tools, better-auth

---

You are able to use the Svelte MCP server, where you have access to comprehensive Svelte 5 and SvelteKit documentation. Here's how to use the available tools effectively:

## Available Svelte MCP Tools:

### 1. list-sections

Use this FIRST to discover all available documentation sections. Returns a structured list with titles, use_cases, and paths.
When asked about Svelte or SvelteKit topics, ALWAYS use this tool at the start of the chat to find relevant sections.

### 2. get-documentation

Retrieves full documentation content for specific sections. Accepts single or multiple sections.
After calling the list-sections tool, you MUST analyze the returned documentation sections (especially the use_cases field) and then use the get-documentation tool to fetch ALL documentation sections that are relevant for the user's task.

### 3. svelte-autofixer

Analyzes Svelte code and returns issues and suggestions.
You MUST use this tool whenever writing Svelte code before sending it to the user. Keep calling it until no issues or suggestions are returned.

### 4. playground-link

Generates a Svelte Playground link with the provided code.
After completing the code, ask the user if they want a playground link. Only call this tool after user confirmation and NEVER if code was written to files in their project.

---

## Svelte rules

The project runs Svelte 5 with `experimental.async` and SvelteKit with remote functions. Write the current form of each feature, not the form older code or older training data uses. `pnpm lint` enforces rules 1, 5 and 9, and `pnpm check` fails on any compiler warning.

1. **Where Svelte has replaced a feature, use the replacement.**
   - `{const x = $derived(…)}`, not `{@const x = …}`. Unlike `{@const}`, a declaration tag is worked out once: `{const x = …}` keeps its first value when what it reads changes. Wrap anything that reads state, props or a block's item in `$derived`: `{const remove = $derived(removeNote.for(note.id))}`. The compiler warns (`state_referenced_locally`) when it is missing.
   - `class={['base', { active }]}`, not `class:active`
   - `{@attach …}`, not `use:`
   - a class with `$state` fields in a `.svelte.ts` file, or `createContext`, not `svelte/store`, `setContext` or `getContext`
   - `$app/state`, not `$app/stores`
   - `$inspect(…)`, not `{@debug …}`
   - `<svelte:window>` or `on` from `svelte/events`, not `addEventListener`
2. **Read data with a remote `query` awaited in the component**: `const notes = $derived(await getNotes())`. Do not add `load` functions for new pages. (The only ones are the page guards in `src/routes/(app)/+layout.server.ts` and `src/routes/(staff)/+layout.server.ts`, which load nothing.)
3. **Change data with a remote `form`**, or with a `command` when there is no form. In the handler, refresh the queries the change affects (`void getMembers().refresh()`), so the new data comes back in the same response. For a list with pages, see "Lists that grow".
4. **When the result of a change is predictable, show it at once** with `withOverride`. `src/routes/(app)/notes/+page.svelte` adds and deletes notes this way. In an `enhance` callback, read what was typed once, before `form.submit()`, from the form itself: `new FormData(form.element).get(field.as('text').name)`. By the time an override runs again or a toast is shown, `form.fields.x.value()` may already have been cleared.
5. **Give elements ids from `$props.id()`**, never fixed strings, so a component can appear twice on a page: `const uid = $props.id()`, then `id="{uid}-email"` and `for="{uid}-email"`. Stories are exempt.
6. **Compute values with `$derived`.** Use `$effect` only to sync with something outside Svelte, and never to set state.
7. **Before using a feature for the first time, read its page** with the Svelte MCP tools above. The autofixer does not know every replacement: it did not flag `{@const}`.
8. **Every rule `eslint-plugin-svelte` offers is switched on or off in `eslint.config.js`.** When an update brings a new rule, `src/lint-rules.spec.ts` fails and names it. Read the rule's docs, then add it to the Svelte rule blocks: on, or off with a comment saying why. Do not turn a rule off just to make the test pass.
9. **Nothing deprecated.** `pnpm lint` rejects any deprecated function or type (`@typescript-eslint/no-deprecated`), such as SvelteKit's `invalidateAll` (use `refreshAll`) or `json` (use `Response.json`). After an update, use the replacement its deprecation note names.

## Text and languages

Text goes through Paraglide (`messages/`). The app ships in English only; a project adds languages. `pnpm lint` enforces rule 1 where it can see the text.

1. **Every piece of text a visitor reads comes from `messages/en.json`.** Import `m` from `#lib/paraglide/messages.js` and write `{m.notes_heading()}`. That covers page titles (`m.page_title({ page: m.notes_heading() })`), `aria-label`s, toasts, validation messages, errors raised in server code and emails. Lint rejects text written into markup, label attributes, toasts and `error()` or `invalid()` calls. It cannot see text in other places, such as a label in a list of options, so check those yourself. Log messages stay in English.
2. **Name a key by its area, then its purpose**: `notes_add_failed`, `sign_in_heading`. Put changing parts in as placeholders (`"Signed in as {name}."`), and never build a sentence by joining messages, because word order differs between languages.
3. **Validation messages are functions**: `v.nonEmpty(() => m.name_required())`. A plain `m.name_required()` would be read once, in whatever language the module happened to load in.
4. **The language is the visitor's choice (a cookie), else their browser's, else English.** URLs carry no language. Dates, times and numbers also follow the visitor's region, which their browser names (`en-US` writes "Dec 4, 2026, 5:30 PM", `en-GB` "4 Dec 2026, 17:30"), else the region the app's text is written for (`en-GB` for its English). Format them with `formatDate`, `formatDateTime` or `Intl` and `formatLocale()` from `#lib/format.ts`, never with `getLocale()` or by hand. Where the reader's region is unknown, as in an email, write the month as a word, since 04/12 is a different day in different places.
5. **Components in `src/lib/components/ui/` translate their built-in text too**, such as a dialog's "Close", under `ui_*` keys. Each is a default that a prop or child replaces. Where the library under a component has English of its own, pass it a message, or put the label on after the library's props if it overrides what it is given (`calendar-next-button.svelte`). Dates and numbers default to `formatLocale()`. One thing is out of reach: bits-ui announces a date picked in a calendar to screen readers in English ("Selected Date: …"), with no option to change it.
6. **To add a language**, add it to `locales` in `project.inlang/settings.json` and add `messages/<locale>.json` with every key in `en.json`; `src/messages.spec.ts` fails if any is missing. A language menu appears in the account menu once there are two.
7. **The English is plain, and says what to do.** It is British English, in sentence case, with no full stop on a title, button or menu item. `src/messages.spec.ts` rejects the words below; each other language follows its own conventions.
   - An error says how to put it right: "Enter your email address", "Enter an email address in the form name@example.com", "Keep it to {max} characters or fewer". Never "valid", "invalid", "required" or "please".
   - A failure says what did not happen, then what to do: "Could not add the note. Try again."
   - A button names what it does, with the same verb as the question it answers ("Remove", not "Yes"). Write "select" or "choose", never "click" or "tap", which belong to one kind of device.
   - A code is for quoting, not for reading: an error page leads with what happened and what to do, and puts the code and any reference after, in small print.
8. **A test takes the app's text from `m`, unless the words are what it checks.** A unit test or a story that needs text the app writes, only to find something or to compare what came back (a button to press, a field's error, a toast, an email's lines), reads it from the message: `getByRole('button', { name: m.confirm_go_back() })`. A change of wording then changes one file. Three kinds of test write the words out instead:
   - **End-to-end tests**, which walk through a task as someone would, reading what is on the screen. They are the check that people see the words meant for them: a test that read `m` would pass on a wrong key or an empty message.
   - **Tests about the words themselves**, such as `src/messages.spec.ts`.
   - **Text a story makes up and passes in**, such as a dialog's `confirm="Leave"` or the options of a Radio Group demo. It is the story's data, not the app's text, and stays where the story's markup can show it.

## Architecture

Server code follows a layered (hexagonal) architecture with commands and queries kept apart: each feature is a folder in `src/lib/server/`, and dependencies point inward. `src/lib/server/notes/` is the worked example. `pnpm lint` enforces rules 1 to 5, the type checker rule 7, the database tests rule 12, and `page-permissions.spec.ts` rule 15.

```
src/lib/server/<feature>/
  domain/                 what things are: types, invariants, policies, and the events it records
                          (events.ts). Imports nothing outside itself.
  application/
    ports/
      note-repository.ts  the write side: what commands need (NoteRepository)
      note-read-model.ts  the read side: what queries need, shaped for screens (NoteReadModel)
    commands/             one file per use case that changes something (add-note.ts), including
                          reactions to events (email-invitation.ts)
    queries/              one file per use case that reads (list-my-notes.ts)
  infrastructure/         adapters that implement the ports (drizzle-note-repository.ts, drizzle-note-read-model.ts)
  index.ts                makeNotes({ db, newId }) plugs the adapters into the use cases; `notes` is it on the
                          app's database. The feature's only public face.
src/lib/server/shared/    the actor, branded ids and email addresses, the id generator, clock, unit
                          of work and event recorder ports, and the domain errors
src/lib/server/uuid.ts    the id generator: UUID v7
src/lib/server/outbox/    stores events and delivers them to their handlers (see "Events and the outbox")
src/lib/server/event-handlers.ts  who reacts to which event
```

1. **Dependencies point inward.** `domain/` and `shared/` import nothing from outside themselves. `application/` imports the domain and its own ports, never `infrastructure/`. Only adapters, entry points and `index.ts` import SvelteKit, Drizzle, Better Auth, the mailer or `#lib/paraglide`.
2. **Everything outside a feature imports it through its `index.ts`**, never a file inside it. Inside a feature, use relative imports.
3. **Entry points stay thin.** Remote functions, `+server.ts` endpoints and hooks check the input (the Valibot schema), check who is calling (the access wrapper), call one use case and refresh what changed. No rules and no queries.
4. **Commands use only the repository; queries use only the read model.** A command reads what it decides on through its repository, inside its transaction, even for a lookup: a read model may later be a cache, replica or search index and so out of date, and its shapes change with the screens. A query never changes anything. The repository has the methods commands need, including loading one thing to decide on (`getOwned`); the read model has everything screens need, including joins such as `NoteWithOwner`, which are types of the read model, not of the domain.
5. **One use case per file.** It exports one factory, `makeAddNote({ noteRepository, newId })`, which takes its ports with only the methods it calls (`Pick<NoteRepository, 'add'>`) and returns an `async` function taking the actor and an input object of plain values: `addNote(actor, { text })`. A reaction to an event takes the event instead of an actor. Use functions and plain objects; no classes except errors, and no dependency injection container: each feature's `index.ts` wires it by hand in one function, `makeNotes({ db, newId })`, so a test or a transaction can build the whole feature on another `db`.
6. **Name port methods after what a use case needs**, such as `listInWorkspace(workspaceId)` or `getInWorkspace(workspaceId, id)`, not a generic `findAll` or `save`. Which rows are in reach is decided inside the adapter's query, not by filtering afterwards.
7. **The domain decides what is valid, and ids are branded.** Each rule about valid data lives in `domain/` as a function that checks a plain value and returns a branded type: `noteText(value)` returns a `NoteText`, `noteId(value)` a `NoteId`. A use case turns its plain input into domain types with them, so the rules hold whoever calls it. Ids are `Brand<string, …>` types (`src/lib/server/shared/brand.ts`), never plain strings, so a `UserId` cannot be passed where a `NoteId` is expected. Database columns carry the same types (`$type<NoteId>()`). The entry point's Valibot schema, which lives in a `*.schema.ts` file, may repeat a rule to explain it in the visitor's language, but it is never the rule. `src/validation-rules.db.spec.ts` lists every schema field with the rule behind it: a domain function, a Better Auth setting, or `none` with the reason. It fails on a field it does not list, and on one that accepts or refuses different input from its rule; add each new field there. A rule Better Auth enforces, such as the password lengths, is set explicitly in `src/lib/server/auth.ts`, never left to its defaults, and the test asks Better Auth itself. Users are written by Better Auth, not through a use case, so its database hooks in `auth.ts` apply the domain's rules for a name and an address (`src/lib/server/shared/`) to every user it writes. A rule for another user field goes there too. Messages that name a limit take it as a placeholder (`m.password_too_short({ min })`), from the same constant as the check. Schemas are synchronous and look nothing up: SvelteKit can run a form's schema for anyone who asks, before the access wrapper and outside the rate limits. A rule that needs data, such as "already a member", lives in the use case and answers when the form is sent, never as people type; and nothing may tell whether an address has an account (Email rule 3). The test fails on an async schema.
8. **Every id is a UUID v7 the app makes.** A command that creates something takes `newId: IdGenerator` (`src/lib/server/shared/ids.ts`); `index.ts` passes `newUuid` from `src/lib/server/uuid.ts`, and tests pass a fixed one. Tables have no default for their id. Better Auth uses the same generator for its tables. Likewise, a use case that needs the time takes `now: Clock` (`src/lib/server/shared/clock.ts`), so tests can fix it.
9. **Throw domain errors, not HTTP errors.** Use cases throw errors from `src/lib/server/shared/errors.ts`: `NotFoundError` for something missing or not the actor's, `ValidationError` for input that breaks a domain rule. `src/lib/server/http.ts` turns them into HTTP errors in one place, and the access wrappers apply it to every remote function. A new kind of domain error gets its mapping there.
10. **Test each layer where it can fail.** Domain rules and use cases get `*.spec.ts` tests, the use cases with a fake port: an object with just the methods they pick. Adapters get `*.db.spec.ts` tests against Postgres (`pnpm test:db`), in transactions that are rolled back (`src/lib/server/db/testing.ts`), because their rules are SQL. A feature can also be tested whole, `makeNotes({ db: tx, newId })` in a rolled-back transaction (`notes.db.spec.ts`).
11. **Generate the files**, do not write the structure by hand: `pnpm make:feature <feature> <Entity>`, `pnpm make:command <feature> <name>`, `pnpm make:query <feature> <name>`. A command gets the repository and a query the read model, each is plugged into `index.ts` for you, and lint reports the TODOs until they are done.
12. **Everything belongs to a workspace.** Each user belongs to at least one workspace (an _organization_ in Better Auth and the database) and works in one at a time: the actor's `workspace`, with their role there (`owner`, `admin` or `member`). A table whose rows belong to a workspace has an `organization_id` column with an index and the `workspaceRows()` policy. Every port method that reads or writes such rows takes the `WorkspaceId`, and use cases pass `actor.workspace.id`; the adapter filters by it and runs its queries in `inWorkspace(db, workspaceId, …)`, so nothing reaches another workspace's rows, and the database refuses them too ("Row-level security"). Its `*.db.spec.ts` tests show that another workspace's rows are out of reach. `src/lib/server/workspaces/` is the feature; the UI says "workspace".
13. **What a role may do is a list of permissions.** `src/lib/server/shared/permissions.ts` lists every `resource: [actions]` pair and grants a bundle of them to each workspace role (`roleGrants`). A use case checks the permission it needs with `demand(actor, 'note', 'create')`, which throws `ForbiddenError` (403), or asks with `can(…)`. A new feature adds its resource there and grants it to each role that should have it. Better Auth's organization plugin is built from the same lists, so its member and invitation operations follow them.
14. **Rules that depend on the thing itself live in a domain policy**, in a `<thing>-policy.ts` file such as `canDeleteNote(actor, note)`: "its author, if their role may delete their own notes, or anyone who may delete any note". A command loads what it decides on through its repository, asks the policy, and throws `ForbiddenError` if the answer is no; use `NotFoundError` instead when the actor cannot see the thing at all. A query uses the same policy to tell the screen what to offer (`canDelete`), so the page shows only what will work.
15. **Each section of `src/routes/(app)/` lists the permission needed to open it** in `src/lib/server/page-permissions.ts` (`'signed-in'` for anyone). The route guard refuses an unlisted section, and `page-permissions.spec.ts` fails if a folder is missing. This only decides who sees a page: the use cases behind it check again.
16. **Full domain modelling only where there are real rules.** Rich domain types with behaviour belong where there are invariants, such as "an invoice cannot change after it is sent": the repository loads it, the domain type decides, the repository saves it. For plain records, `domain/` is just the types. Adapters take a `Database` (`#lib/server/db/index.ts`), which can be a transaction.
17. **A command that writes several things, or records an event, takes a unit of work** (`UnitOfWork` in `src/lib/server/shared/unit-of-work.ts`). Its `run(async ({ invitationRepository, events }) => …)` hands the work ports bound to one transaction, so all of it is saved or none of it is. `index.ts` builds it with `makeUnitOfWork(db, (tx) => ({ … }))` from `src/lib/server/db/unit-of-work.ts`; tests pass `fakeUnitOfWork(ports)` from `src/lib/server/shared/testing.ts`. A rule that needs a lock, such as "a workspace keeps an owner", takes it inside the unit of work (`lockOwners`).

### Where this differs from Explicit Architecture, on purpose

Do not "fix" these without asking: each is a choice.

- **No command or query bus.** Use cases are plain functions called through `index.ts`, so types flow end to end. What a bus adds around every command is done by the access wrappers, and transactions by the unit of work.
- **No dependency injection container.** Each feature is wired by hand in one function in its `index.ts` ("pure DI"). Tests pass fakes to a use case's factory, or build the whole feature on a transaction.
- **No interfaces for the entry points to call.** They import the use cases from `index.ts`; TypeScript infers their types.
- **Repositories live in `application/ports/`,** beside the read models, not in the domain as classic DDD has it.
- **Which workspace's rows are in reach is enforced in the adapter's SQL**, by the workspace id every method takes, so a list never loads rows the actor may not see, **and again by Postgres** ("Row-level security"), so a query that forgets the filter finds nothing. Who may _change_ a row is decided in the domain's policy (rule 14).
- **A read model may join another feature's tables** (the staff list joins the auth `user` table) rather than go through that feature. Writes never cross features this way.
- **Events go through a table and a worker, not a message broker.** The outbox is two Postgres tables and a worker in the app's own process. It needs nothing extra to run, and an event is saved in the same transaction as its change.
- **A reaction is an ordinary command that takes the event.** There are no separate listener classes; `src/lib/server/event-handlers.ts` maps each event to the use cases that react to it.

## Events and the outbox

Side effects of a change, such as an invitation email, run after the change is saved and are retried until they work. `src/lib/server/workspaces/` is the worked example: inviting someone records `workspaces.invitation_sent`, and its handler emails the invitation.

1. **A domain event is a business fact in the past tense**, defined in the feature's `domain/events.ts` as plain JSON data (dates as ISO strings) with a `type` of `<feature>.<fact>`, such as `workspaces.invitation_sent`. It carries what its handlers need, including the language to write to people in, so they need not look it up.
2. **A command records events through its unit of work** (Architecture rule 17): `events.record({ type: 'workspaces.invitation_sent', … })`. The event is saved in the same transaction as the change, so a rolled-back change leaves no event. The one exception is a change Better Auth makes in a transaction of its own, such as a new password: record the event straight after it succeeds (`change-password.ts`), so at worst a notice goes missing, never one for a change that did not happen. The recorder a feature gets (`EventRecorder<WorkspaceEvent>`) accepts that feature's events only.
3. **`src/lib/server/event-handlers.ts` lists who reacts to what**: for each event type, its handlers by name. A handler is an entry point that calls one use case from a feature's `index.ts`: a command that takes the event instead of an actor. Add each feature's events to `RecordedEvent` there. It is also where features meet without importing each other: the workspaces feature records what happened, and the list tells the audit log in the audit log's own terms. The names are stored, so do not rename a handler while deliveries under the old name are waiting.
4. **Handlers run after the commit, never inside the command's transaction**, each on its own and retried with growing delays (`src/lib/server/outbox/worker.ts`). If a reaction must succeed or fail together with the change, it belongs in the command, not in a handler. A handler may run more than once, so it must be safe to repeat: `email-invitation.ts` checks that the invitation is still the one the event describes before sending.
5. **A handler throws to be retried, or throws `PermanentFailure` when retrying cannot help.** `deliverEmail` in `src/lib/server/email.ts` does this for an address the mail server refuses.
6. **An application event is a fact about the app's own machinery**, recorded only by the outbox. There is one: `outbox.delivery_gave_up` (`DeliveryGaveUp`), recorded when the outbox gives up on a delivery. A feature that cares reacts by calling its own command, which records a domain event if the fact matters to the business: an invitation email that gave up marks the invitation as not delivered, and records `workspaces.invitation_undeliverable`, whose handler tells the inviter. When a handler of `outbox.delivery_gave_up` itself gives up, the outbox only logs it.
7. **Only facts something reacts to go in the outbox.** What only needs to be seen later, such as a sign-in or a retry, goes to the logs.
8. **Anything sent outside the app is translated by a handler** into a format of its own, such as a versioned webhook body. Domain events are never published as they are, so they can change freely.
9. **The worker starts in `init` in `src/hooks.server.ts`** and stops when the server shuts down. Recording an event wakes it through a Postgres notification; otherwise it looks for due work every ten seconds. Several servers can run it at once. Delivered events are deleted after seven days; deliveries it gave up on are kept for thirty, in `outbox_delivery`, with their last error. `pnpm outbox:failed` lists them and `pnpm outbox:retry` puts them back in the queue (`scripts/outbox.ts`); there is deliberately no page for it.
10. **Import the outbox through `#lib/server/outbox/index.ts` only.** `pnpm lint` enforces this.
11. **Test a change through to its reactions with `makeTestApp(tx)`** from `src/lib/server/app-testing.ts`: the features and the real handler list on a rolled-back transaction, with a fake mailer and session. Call a command, then `deliver()` to run the outbox, then check what reacted (`src/lib/server/audit/audit-log.db.spec.ts`).

### The audit log

`src/lib/server/audit/` keeps what happened in each workspace, who did it and when, and the Activity page (`/activity`, for owners and admins: the `audit` permission) shows it.

1. **Entries are made from events**, by an `audit.record` handler in `src/lib/server/event-handlers.ts`: `auditLog((event) => ({ workspaceId, actor, action, subject, role, previousRole }))`. Nothing calls the audit log directly.
2. **Something worth auditing records an event** that carries its `workspaceId` and the `actor` (`Person`: id and name at the time). Add the event's handler with `auditLog(…)`, an action to `auditActions` in `src/lib/server/audit/domain/audit-entry.ts`, and its sentence to `src/routes/(app)/activity/describe-entry.ts` and `messages/en.json`. The type checker points at the `switch` until it is there.
3. **Entries are never changed.** Names are kept as they were, an entry keeps its actor's name after the account is deleted, and one event makes at most one entry however often its handler runs. Entries go when their workspace does.

## Access rules

The app is private by default. Two checks enforce this, and each covers what the other cannot. These are hard requirements, and `pnpm lint` and `pnpm check` enforce rules 1, 3, 4 and 5.

1. **Every remote function states who may call it.** In a `*.remote.ts` file, every export has the form `export const name = query|form|command(…, wrapper(handler))`, with the wrapper imported from `#lib/server/access.ts`:
   - `authed` refuses callers without a session (401) and passes the signed-in user to the handler as its first argument. A form sent without one is redirected to sign-in instead, coming back to its page afterwards, since a refusal would read as "try again".
   - `staff` also refuses users who are not staff (403) and passes a `StaffActor`. Staff are the people who run the app, across every workspace: users with Better Auth's site-wide `admin` role (`pnpm auth:make-staff`). They are not a workspace's admins.
   - `anonymous` marks a function as public on purpose.

   Never use an `eslint-disable` comment to skip this rule: `anonymous` is the escape hatch.

2. **Every route is private unless it is in `src/routes/(public)/`, routes in `src/routes/(staff)/` are for staff only, and routes in `src/routes/(app)/` need the permission listed for their section** (Architecture rule 15). Routes in `src/routes/(open)/` are for everyone, signed in or not: only the endpoints that links in emails lead to and that must work either way, such as `verify-email`. The route guard in `src/hooks.server.ts` redirects signed-out visitors to `/sign-in` and sends signed-in visitors away from the public pages, but only requests from a browser (`fromBrowser`: asking for HTML, or SvelteKit's page data). A program calling a private endpoint without a session gets a 401 it can act on, and a public endpoint answers whoever calls. The guard also answers 403 to non-staff in the staff group and to anyone without a section's permission. It covers pages, load functions and `+server.ts` endpoints, with one split: a page a signed-in visitor may not open is refused by the `+layout.server.ts` of `(app)` and `(staff)` (`guardPage` in `src/lib/server/access.ts`), because an error thrown in a hook skips the app's error page. The hook refuses everything else, such as endpoints and page data, and also any page that resets its layouts (`+page@.svelte`, or inside a `+layout@….svelte`), which skips the guarding layout. Keep those two layout files. It does not cover remote functions, because a remote call reports its page in a header the client controls. Never prerender a private route: prerendered pages skip the guard.
3. **Remote functions in `src/routes/(staff)/` may only use `staff`.** A function written for a staff page lives in that folder. A staff page may still call ordinary `authed` functions that live elsewhere.
4. **Remote functions never query the database.** They call use cases from `#lib/server/<feature>/index.ts` (see "Architecture"), and importing the database or Drizzle in a `*.remote.ts` file is a lint error.
5. **Use cases take the caller as their first argument and decide what that caller may touch.** The caller is an `Actor` (`src/lib/server/shared/actor.ts`): the signed-in user and the workspace they are working in, which is what `authed` passes. A use case passes `actor.workspace.id` to port methods, which filter by workspace inside the query, and asks the domain's policy before changing anything (see "Architecture"). A use case for staff only takes a `StaffActor`, so a handler wrapped in `authed` cannot call it: it fails type-check. Only `asStaff` in `#lib/server/access.ts` produces a `StaffActor`; never cast to it.
6. **Read the caller from `event.locals.actor`.** The session is looked up, and the actor built (`actorFor` in `src/lib/server/access.ts`), once per request in `src/hooks.server.ts`. A user with no workspace yet is given their own there. Do not call `auth.api.getSession` anywhere else.
7. **Anything a signed-out visitor can trigger goes through `callAuth`** in `src/lib/server/auth.ts`, not `auth.api.*`. Better Auth only rate-limits requests that pass through its handler. Its HTTP endpoints (`/api/auth/*`) are deliberately not mounted, and `callAuth` relies on that to trust the client address it sends. Ask before mounting them.
8. **Better Auth's admin operations** (set a role, ban, impersonate and so on) are reachable only from server code that calls `auth.api.*` behind the `staff` wrapper, through a port of a feature: `src/lib/server/users/` bans and unbans this way (`better-auth-bans.ts`). Ask before exposing impersonation.
9. **Pages load nothing from other sites.** The Content Security Policy in `vite.config.ts` only allows scripts, styles, fonts, images and requests from the app itself, and no inline scripts. A web font, analytics script, embedded video or external image needs a change to that policy: ask first, and never loosen `script-src`. `src/routes/security.e2e.ts` fails if a page breaks the policy.

## Logging

The server writes its log as JSON lines on standard output, which every host collects (`src/lib/server/log.ts`, with pino). In `pnpm dev` the same lines print readably. `pnpm lint` enforces rule 1.

1. **Log through `log` from `#lib/server/log.ts`**, never `console`: `log.info('Outbox started')`, `log.error('Could not send an email', { err })`. Scripts in `scripts/` print to the terminal and are exempt.
2. **A message says what happened, in English; details are ids, counts and durations.** An error goes in `err`, which keeps its stack.
3. **Never log who people are or what they typed**: no passwords, tokens, email addresses, names, IP addresses, request bodies or full URLs (a query string can hold a reset token). Log the user id or workspace id instead. Fields named `password`, `token`, `email`, `to`, `cookie` and the like are removed, and anything shaped like an email address is masked, but that is a safety net, not permission.
4. **Pick the level by who needs to act.** `error`: something failed that someone must look at. `warn`: handled, but worth noticing, such as a retry or a rate limit. `info`: the server starting and stopping, and one line per request. `debug`: detail for chasing a problem, off unless `LOG_LEVEL=debug`.
5. **Each request writes one summary line** (`handleLogging` in `src/hooks.server.ts`): method, route, remote function, status, duration, user and workspace. Every line written during the request carries its `requestId`, and the response sends it back in `x-request-id`, so a report can be matched to its lines. Do not add a line per request elsewhere.
6. **Let unexpected errors reach `handleError`; do not catch them to log them.** `src/hooks.server.ts` logs each with its stack and a short reference (`K7Q2-M9XD`, `src/lib/server/unexpected-error.ts`), and the visitor sees only a plain message and the reference, which they can quote. Catch an error only to handle it: retry, turn it into a domain error, or tell the person what to do. A failed remote function shows the reference in its toast (`toastFailure`, see "App shell"). Errors in the browser get a reference too (`src/hooks.client.ts`), but are only written to the browser's console.

### Tracing

Traces use OpenTelemetry and are off unless `OTEL_EXPORTER_OTLP_ENDPOINT` names a collector, or `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` an address for traces alone (`src/instrumentation.server.ts`, `src/lib/server/tracing.ts`).

1. **What is traced**: SvelteKit's spans for each request, hook, remote function, endpoint and `load` (`tracing.server` in `vite.config.ts`); Better Auth's own, including its database calls; and one span per outbox delivery, linked to the trace of the request that recorded the event (the event stores it in `trace_parent`). The app's own database queries are not traced: Drizzle's tracing is switched off in its current release, and postgres.js has none.
2. **Logs and traces find each other.** Every log line written inside a trace carries its `traceId`, and each request's root span carries `app.request.id`, `user.id` and `app.workspace.id`.
3. **Spans follow the logging rules**: attributes are ids, never what people typed or who they are. On the way out, addresses lose their query string and email addresses are masked, in attributes, errors and status messages (`PrivateSpanProcessor`), but that is a safety net, not permission.
4. **To trace work of your own**, start a span in an adapter or entry point with `trace.getTracer('shark.<feature>').startActiveSpan(…)` from `@opentelemetry/api`, never in `domain/` or `application/` (Architecture rule 1; `pnpm lint` enforces it). Without a collector, it costs next to nothing.
5. **To see traces locally**, run `docker compose --profile telemetry up -d`, put `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318` in `.env`, restart `pnpm dev`, and open http://localhost:16686. Jaeger keeps them in memory only.

### Metrics

Metrics use OpenTelemetry too, and go to the same collector as traces, or to `OTEL_EXPORTER_OTLP_METRICS_ENDPOINT` (`src/instrumentation.server.ts`, `src/lib/server/metrics.ts`). They are added up on the server and sent once a minute (`OTEL_METRIC_EXPORT_INTERVAL`). Logs and traces say what happened to one request; metrics say how many and how fast, for dashboards and alerts.

1. **What is measured**:
   - `http.server.request.duration`: each request, in seconds, by method, route, remote function and status. It is recorded beside the request's log line (`handleLogging`, `src/lib/server/request-metrics.ts`), and follows OpenTelemetry's names, so dashboards made for HTTP servers work.
   - `app.outbox.deliveries` and `app.outbox.delivery.duration`: each delivery, by handler, event type and outcome (`done`, `retry` or `dead`).
   - `app.outbox.due` and `app.outbox.lag`: the deliveries due now, and how many seconds the oldest waiting work has been due. Lag is the one to alert on: it grows when the worker has stopped or a handler keeps failing. Every server reports the same queue, so take the largest (`src/lib/server/outbox/metrics.ts`).
2. **Attributes take a few known values only**: a route, a method, a status, a handler's name. Each distinct set of values is a series of its own, which a monitoring service stores and charges for, so never a user id, workspace id, email address or anything a caller can make up. Those belong in logs and traces. `recordRequest` turns an unknown method into `_OTHER` and leaves out the remote function of a 404 for this reason.
3. **To measure something of your own**, make its instruments with `instruments('shark.<feature>', (meter) => ({ … }))` from `#lib/server/metrics.ts`, in an adapter or entry point (not `domain/` or `application/`; `pnpm lint` enforces it), and call them where it happens. A meter taken before metrics start measures nothing, which `instruments` gets round by making them on first use. Name a metric `app.<feature>.<thing>`, give it a unit, and record durations in seconds with `durationBuckets`. Test it with `TestMetricReader` (`src/lib/server/metrics-testing.ts`).
4. **To see metrics locally**, run `docker compose --profile telemetry up -d`, put `OTEL_EXPORTER_OTLP_METRICS_ENDPOINT=http://localhost:9090/api/v1/otlp/v1/metrics` in `.env` (and `OTEL_METRIC_EXPORT_INTERVAL=5000` to see them sooner), restart `pnpm dev`, and open http://localhost:9090. Prometheus writes the names with underscores and units: `http_server_request_duration_seconds_count`, `app_outbox_lag_seconds`.

## Email rules

1. **Send email only through `src/lib/server/email.ts`.** An email that follows from a change goes through the outbox ("Events and the outbox"): a handler calls a mailer port whose adapter uses `deliverEmail`, which waits and throws, so failures are retried. Better Auth's own emails use `sendEmail`, which does not make the caller wait, so a request takes the same time whether or not an email goes out.
2. **A link in an email points at one of this app's pages**, never at `/api/auth/*`, which is not served. The page or endpoint then calls Better Auth on the server. `src/routes/(open)/verify-email/+server.ts` is the example.
3. **A form that takes an email address answers the same way whether or not the address has an account.** Sign-up and "forgot password" both do. Do not add a message that tells the two cases apart.
4. **Every email is written once, as content, and sent as both plain text and HTML.** Its words are in `messages/`, split into a greeting, paragraphs, one action (a button label and its link) and closing paragraphs, and `src/lib/server/emails/templates.ts` puts them together; `composeEmail` makes both versions from that, through `EmailLayout.svelte`. A new email gets a function there and a story in `src/stories/Email.stories.svelte`. Each part is a whole sentence: never build one by joining messages.
5. **The email layout is the one place with inline styles and fixed colours.** Mail apps ignore stylesheets, classes, CSS variables and oklch(), and Outlook lays out only tables, so `EmailLayout.svelte` uses tables, a `style` on each element and the light theme's colours as hex (`palette.ts`). Lint allows this in `src/lib/server/emails/` only. When the colour tokens change, change `palette.ts` with them. Emails have no images, which some mail apps hide.

## Database rules

1. **Change the database only through migrations.** After editing the schema (`src/lib/server/db/app.schema.ts`, or `pnpm auth:schema` for Better Auth's tables), run `pnpm db:generate`, read the SQL it wrote to `drizzle/`, apply it with `pnpm db:migrate`, and commit the schema and the migration together. CI fails if they disagree. The server also applies any migrations it has not had when it starts, so a deployment's migrations run automatically.
2. **Never edit or delete a migration that has been committed.** Write a new one. Never run `drizzle-kit push`: it changes a database without recording how.
3. **Stop and ask before a migration that drops or rewrites data**, such as removing a column or table, or changing a column's type.
4. **Once an app is deployed, a new required column on a table that has rows goes in three migrations**: add it as nullable (`pnpm db:generate`), fill it in (`pnpm db:generate --custom`, then write the SQL), and make it required (`pnpm db:generate` again). Test them on a scratch database with rows in it before applying them. Until the first deployment there is no data to keep: ask before squashing the migrations into one initial migration instead.

### Row-level security

The database checks, behind every adapter's `organization_id` filter, that a query reaches one workspace's rows only. `src/lib/server/db/workspace-rows.ts` and `src/lib/server/db/scope.ts` hold it; `workspace-rows.db.spec.ts` and `scope.spec.ts` enforce rules 1, 3 and 4.

1. **Every workspace table has the `workspace_rows` policy**: `workspaceRows()` first in its extra config in `app.schema.ts`, then `pnpm db:generate`. A row can be read or written only in a transaction that names its workspace. Better Auth's `member` and `invitation` are exempt, because Better Auth queries them itself and checks membership first.
2. **The app's queries run as the role `shark_app`**, which owns nothing, so the policies apply to it. The connection in `src/lib/server/db/index.ts` switches to it when it opens, and `inRolledBackTransaction` does the same, so tests see what the app sees. Migrations, `pnpm db:seed` and the scripts connect as the owner and are not held to the policies. Migration `0006_app_role.sql` makes the role and grants it every table, including later ones.
3. **An adapter runs a workspace table's queries in `inWorkspace(db, workspaceId, (tx) => …)`**, with the workspace id its method was given, and keeps the `organization_id` filter in the query as well. Without it the table looks empty: a forgotten scope finds nothing rather than everything. It opens a transaction, or a savepoint inside a unit of work, and the setting ends with it, so a pooled connection never carries it to the next query.
4. **`acrossWorkspaces(db, …)` reaches every workspace**, for work that belongs to no one workspace, such as the staff pages. `scope.spec.ts` lists the files allowed to use it, with the reason; tests may use it freely.
5. **Deleting a workspace or a user still reaches their rows**: foreign keys' `cascade` and `set null` are not held to the policies.

---

## Design rules

The UI is built from shadcn-svelte components in `src/lib/components/ui/` and design tokens in `src/routes/layout.css`. These rules are hard requirements, and `pnpm lint` enforces most of them.

1. **Token names only.** Style with theme classes such as `bg-primary`, `text-muted-foreground` and `border-border`. Tailwind's default colour palette is removed, so `bg-blue-600` does not exist. Never use arbitrary values (`p-[13px]`, `text-[#333]`), inline `style` attributes or `<style>` blocks outside `src/lib/components/ui/`.
   The same applies to the role tokens for typography (`text-display`, `text-heading`, `text-subheading`, `text-body`, `text-caption`), elevation (`shadow-raised`, `shadow-overlay`, `shadow-modal`), stacking (`z-raised`, `z-sticky`, `z-overlay`, `z-toast`) and motion (`duration-fast`, `duration-base`, `duration-slow`, `ease-standard`): outside `src/lib/components/ui/`, use the role, never the raw step (`text-sm`, `shadow-md`, `z-50`, `duration-200`). Spacing uses steps 0, 1, 2, 3, 4, 6, 8, 12 and 16 or the layout tokens `field`, `stack`, `gutter` and `section` (for example `gap-field`, `gap-stack`, `p-gutter`). The roles are defined, with the reasoning for each value, in `src/routes/layout.css`. A new role must also be registered in `src/lib/utils.ts`.
2. **Never hand-roll a component.** Do not write raw `<button>`, `<input>`, `<textarea>`, `<label>`, `<select>` or `<dialog>` elements outside `src/lib/components/ui/`, and do not build a look-alike from `<div>`s. Use the existing component.
3. **Use the best-fitting shadcn-svelte component, installed or not.** Before building any piece of UI, check the component catalogue below against what is installed in `src/lib/components/ui/`. If a component that is not installed would do the job better than making do with an installed one, stop and ask to add it, and name it. Do not install one unasked, and do not settle for a poorer fit without saying so. Components are added with `pnpm dlx shadcn-svelte@latest add <name>`. If nothing in the catalogue fits either, stop and ask; do not build one. New tokens are added in `src/routes/layout.css`, and only when asked.
4. **Every component has a story.** When a component is added or its variants change, add or update `src/stories/<Name>.stories.svelte` so every variant is shown. Stories run as tests, and accessibility violations fail them. The component's own file starts with an `<!-- @component … -->` comment that says what it is for and when to use another instead; `pnpm test:storybook`, which runs on GitHub, fails without it. A story whose reason is not plain from its name says why you would use it, in an HTML comment directly above `<Story>`. Storybook shows both on the component's docs page (`tags: ['autodocs']`), and lists them in its catalogue for agents; it ignores `//` comments. Stories that share state or cover the page go in frames there (`docs: { story: { inline: false } }`), and one whose test moves the focus is left off it (`tags={['!autodocs']}`), because the page would jump.
5. **Everything clickable shows the pointing hand**, buttons and menu items as well as links. A base style in `src/routes/layout.css` gives it to buttons and to elements with a clickable role (`menuitem`, `option`, `tab` and so on), and the Button and Dropdown Menu stories check it. Do not put `cursor-default` on a clickable element; when adding a shadcn-svelte component, remove any it sets on its items.
6. **Light and dark come from the tokens.** Each colour token in `src/routes/layout.css` holds a light and a dark value (`light-dark(…)`), so a page styled with tokens works in both themes. Never write `dark:` classes outside `src/lib/components/ui/`: if something looks wrong in dark mode, change the token. A new colour token needs both values. Stories run in both themes, so the accessibility checks cover the contrast of each. The visitor picks Light, Dark or System in the account menu (`src/lib/theme.ts`).
7. **Escape hatch.** If a rule truly cannot be followed, use an `eslint-disable-next-line <rule>` comment with a reason after `--`. Never disable a rule for a whole file.

Import components with the `#lib` alias, for example `import { Button } from '#lib/components/ui/button/index.js'`. `$lib` does not exist in this project.

### App shell

Signed-in pages share one layout: a sidebar with the page links and the account menu, from `src/lib/components/app/app-shell.svelte`.

- **A new signed-in page goes in `src/routes/(app)/`** (or `src/routes/(staff)/` for staff), and gets an entry in `src/lib/server/page-permissions.ts`. The layouts there wrap it in the shell. Pages in `src/routes/(public)/` have no shell: each is a `PublicPage` ("Page layouts" rule 8).
- **A page renders its content only, inside a `Page`** (`src/lib/components/page/page.svelte`), which sets its title, width and padding: see "Page layouts" below. Do not add a `<main>`, a full-height wrapper or a centred Card.
- **The sidebar's header is the workspace switcher** (`src/lib/components/app/workspace-switcher.svelte`): it lists the user's workspaces and offers "New workspace" unless `usersMayCreateWorkspaces` (`src/lib/server/workspaces/domain/workspace-policy.ts`) is false. Switching or creating a workspace reloads every query on the page.
- **To put a page in the sidebar**, add it to the `links` list in `app-shell.svelte` with its section. A link shows only to those who may open its section (`sections` from `getUser`, `openableSections` in `src/lib/server/page-permissions.ts`), so a page members cannot open is not offered to them.
- **The account menu** (the sidebar's footer) leads to `/account`, which shows their name and email address, with a button on each row that opens a dialog to change it, change the password or delete the account (`src/lib/server/accounts/`). Changing the address takes a link to the current address, then one to the new one; changing the password signs out every other session; deleting needs the password, is refused while it would leave a workspace with other people and no owner, and takes workspaces nobody else is in with it.
- **Leaving a workspace** is in the switcher. It is refused, with the reason shown, to a workspace's last owner and to someone with no other workspace; removing someone on the members page never applies to yourself.
- **Members and invitations.** `/members` lists the workspace's members and pending invitations; what each person may change there follows their role. An invitation email links to `/invitations/<id>`. Someone signed out signs in and comes back there; someone without an account signs up with the invited address and finds the invitation on the home page.
- **Errors show inside the shell** for signed-in visitors: `src/routes/+error.svelte` is the only error page, and wraps itself in the app shell when `getShell()` (`src/lib/shell.remote.ts`) finds a session, so a 404 or 403 keeps the sidebar. Signed-out visitors get a plain card.
- **Use the components made for each state**: an **Empty** for a list with nothing in it (with an icon, a title and what will appear there), an **Alert** for a notice on the page (`role="status"` unless it is urgent), an **Item** in an **Item.Group** for a list of things with actions (give each `role="listitem"`), and a **Spinner** in a button while its form is pending (`role="presentation" aria-hidden="true"`, since the button's text says what is happening).
- **Build each form field with `FormField`** (`src/lib/components/forms/form-field.svelte`): the label, the control (from its `control` snippet, spreading the attributes it is given), an optional hint (`description`) and the field's `issues()`. It links the hint and errors to the control with `aria-describedby`, so a screen reader reads them with the field. Its errors are not a live region, on purpose: they change as people type, and announcing each change would keep interrupting. Messages for the form as a whole, such as a wrong password, keep `role="alert"`.
- **A choice in a form is a `FormRadioGroup` or a `FormSelect`** (`src/lib/components/forms/`), never a bare RadioGroup or Select. Use radio buttons for up to about five options that need explaining, each with what it means, as the invite form's role has (`src/routes/(app)/members/invite-form.svelte`): `<FormRadioGroup label={…} name={role.as('select').name} issues={role.issues()} options={…} initial="member" />`. Use a `FormSelect`, with the same props, for a longer list, or one whose options explain themselves. Both keep their choice in state of their own, which a form's reset does not reach, so bare they keep the last choice after the form has been sent and emptied. `src/validation-rules.db.spec.ts` fails on a Select or RadioGroup with a `name` anywhere else.
- **Every form with a schema checks as people type**: `{@attach formValidation(form, schema)}` from `src/lib/form-validation.svelte.ts`, which sets the form's check in the browser (do not call `form.preflight()` yourself). A field's errors show once it has been typed in and left, follow the typing after that, and go when the mistake is fixed. An empty field is unfinished, not wrong: nothing is said about it until a submission is refused, and from then on until one goes through. A refused submission moves focus to the first field with an error, or on a touch screen scrolls it into view, since focusing it would bring up the keyboard over its error. It checks in the browser only: never call `form.validate()` yourself, since without `preflightOnly` each check goes to the server unguarded. `src/validation-rules.db.spec.ts` fails on a form without it and on any other `validate()` or `preflight()` call.
- **Where a form is decides what happens to something typed and not sent**, and nothing else does: no form has a setting, and nothing is guessed from what its fields hold. `formValidation` applies it (`src/lib/form-validation.svelte.ts`, `src/lib/unsaved-changes.svelte.ts`), and `src/validation-rules.db.spec.ts` ("where forms live") fails on a form in the wrong place.
  1. **A form on a page adds something new**, such as a note, and its fields open empty. What is typed is a draft: found again it can only be read as not sent, so it waits while they move around the app and nothing asks.
  2. **A form that changes something saved goes in an `ActionDialog`** (`src/lib/components/forms/action-dialog.svelte`), opened by a button on a page that only shows the saved value: `src/routes/(app)/account/` is the example. Kept on a page as a draft, it would look saved when found again. The dialog stays open while the form is refused or fails, and closing it forgets what was typed, without asking. The check fails on any on-page field that opens with a value (`field.as('text', value)`, or a `value` written on the control); when the value is a default for something new, such as a title of "Untitled", list the file in `opensWithADefault` there, with the reason.
  3. **There is no page that edits yet.** A form too big for a dialog, or one that must be reachable by a link, needs a page of its own that asks before it is left and forgets what was typed. Stop and ask before building one: it needs a component that says so explicitly, and its check.
  4. **In the signed-in app, a password is typed only in a dialog**, and a form with a password is forgotten as soon as it is left. A password never counts as a change.
  5. **Closing the tab, reloading or leaving the app with a draft anywhere gets the browser's own question.** Anything that changes what the pages are about, as switching workspace does, calls `discardingUnsaved(m.workspace_switch_discard())` first, which asks and then forgets them. Its argument is what the button that goes on says, naming what they were doing: "Discard and switch". The public pages never ask and keep nothing.
  6. **A form has changes while a field differs from what it opened with**, so a save that fails leaves it changed. Keep the submit button enabled whatever the form holds, except while it is being sent: a disabled button cannot be reached with Tab and does not say why.
  7. **A form that stays on the page is emptied once it has been sent**: `form.element.reset()` in its `enhance` callback, after `form.submit()` has worked, as `src/routes/(app)/notes/+page.svelte` does. If they have typed something else while it was on its way, `formValidation` keeps that instead: it is the start of the next one. So never disable a field while its form is being sent, and never empty a field by setting its value (`fields.set(…)`): the check fails on that outside the files it lists, each with its reason.
- **Nothing outlives the person who used the tab.** Any move from a signed-in page to a public one, after signing out, deleting the account or a session that ended, loads that page afresh (`leaveApp` in `src/lib/unsaved-changes.svelte.ts`), so whoever uses the tab next finds nothing from before: nothing typed, passwords included, and none of the data the app had loaded. The sign-in and sign-up forms forget what was typed once they have worked, so a password is not kept for the rest of the visit.
- **Report the result of an action with a toast**, inside the form's `enhance` callback: `toast.success(…)` from `svelte-sonner` when it worked, and `toastFailure(m.notes_add_failed(), caught)` from `src/lib/toast-failure.ts` in the `catch` when it did not. `src/routes/(app)/notes/+page.svelte` is the example. `toastFailure` adds what the server said: the reason it refused, or, for an error nobody expected, its reference to quote. A failure stays until it is closed, since one that goes by itself can be missed; a toast that only says something worked goes by itself. `pnpm lint` rejects `toast.error` in pages and components. Validation messages stay next to their field.
- **Waiting, and anything that fails, follows "Waiting and failure" below.** In short: await a page's data, and never give a page a skeleton or a `pending` snippet.

### Page layouts

Every signed-in page is one of four kinds, and starts by choosing which. The "Page layouts" page in Storybook (`src/stories/PageLayouts.mdx`) shows each, on a computer and on a phone. `src/page-layouts.spec.ts` enforces rules 1 and 8.

| The page is about        | Use         | What is on it, from the top                                                                                |
| ------------------------ | ----------- | ---------------------------------------------------------------------------------------------------------- |
| Many things of one kind  | A list      | The title, a way to add one, a way to find one, the list, then other pages of it                           |
| One thing                | One thing   | A way back, its name and state, what can be done to it, its details, a section for what belongs to it      |
| Things set once          | Settings    | A row for each, showing what is saved, and last whatever deletes everything                                |
| The workspace as a whole | An overview | What is waiting for them, then a section for each part of the app: its newest few, and the way to the rest |

1. **Everything on the page goes inside `<Page title={…}>`**, which writes the `<h1>` and the tab's title. `description` says what the page is for, in one sentence. A page about one thing also takes `back` (its list, which the link returns to as it was last seen, page and search included), `status` (a Badge) and `actions`.
2. **One `default` button in a view**; the rest are quieter. When one thing has more than three actions, the one or two used most are buttons and the rest go in a Dropdown menu.
3. **A part with a heading of its own is a `PageSection`**, or a `SlowSection` if its data is slow. The details of one thing are a `FactList`.
4. **One column, in the same order on every screen.** A page arranges itself by the room it has, not by the screen's width, since the sidebar takes some of it: use container variants (`@md:`), which `Page` sets up, rather than `md:`.
5. **Nothing scrolls sideways on a phone.** A table keeps two or three columns there and puts the rest under the name, as `members-table.svelte` does.
6. **`width="wide"` is for a table of five columns or more.** Lines of text get hard to read.
7. **An overview only points the way.** The home page (`src/routes/(app)/+page.svelte`) is the one overview: its title is the workspace's name, what is waiting for them (an invitation) comes first and can be answered there, then a `PageSection` for each part of the app they can open (`sections` from `getUser`), with a few of it (the newest three, where it has an order) and a "See all …" button to its page, where things are done. It calls the same queries as those pages, for their newest page, so each is loaded once. A new part of the app adds its section there.
8. **A page people see signed out is a `PublicPage`** (`src/lib/components/page/public-page.svelte`): one card in the middle of the screen, its `title` the heading and the tab's title, and a `notice` above it for something true of the page, such as why they were sent there. Its content is a `Card.Content` and a `Card.Footer`, inside a form if there is one. The sign-in and sign-up forms are only the form, so the page draws the card.

### Deleting and undoing

**Ask first only when it affects other people or cannot be reversed. Do anything else at once, with "Undo".** The "Deleting and undoing" page in Storybook (`src/stories/DeletingAndUndoing.mdx`) shows both. `src/deleting-and-undoing.spec.ts` lists every remote function that changes something with what stands between a slip and a loss, and fails on one it does not list.

1. **Done at once**: the change shows straight away (`withOverride`), and once the server has saved it, `toastUndo` (`src/lib/toast-undo.ts`) says so with an "Undo" button. It stays until it is closed or the next "Undo" takes its place, never on a timer: a timer is a race that people using a keyboard, a screen reader or a switch can lose (WCAG 2.2.1). Once undone, the answer takes the toast's place.
2. **Undo needs the server to have kept it.** Deleting sets a time on the row (`deleted_at`) instead of removing it, every query leaves such rows out, a `restore-…` command clears the time, and a job in `src/lib/server/clean-up.ts` deletes them for good after an hour. `src/lib/server/notes/` is the example. Keep only what its owner deleted: what someone else took down is deleted at once, so that they cannot bring it back.
3. **Asking first** is a `ConfirmDialog` (`src/lib/components/forms/confirm-dialog.svelte`). Its title is a question naming the thing or the person, its text says what will happen and whether it can be put right, and its button repeats the question's verb, never "Yes" or "OK". Pass `updates` when the result is predictable and the dialog closes at once; without it, the dialog waits for the answer with a spinner. If it needs something typed, such as a reason or a password, use an `ActionDialog`, with `destructive` when it cannot be undone: it stays open with what was typed if it fails.
4. **Deleting an account, or anything with everything in it, also asks for the password.**
5. **A change they can simply change back**, such as a theme or someone else's role, happens at once with a plain toast. Giving up a role or access of their own asks, because only someone else can give it back.
6. **Focus stays where the row was.** When a row goes, the button that had focus goes with it, and the browser drops focus to the start of the page. Put `{@attach keepFocus()}` (`src/lib/keep-focus.ts`) on every list whose rows can be removed, an `Item.Group` or a `Table.Body`: focus moves to the same button in the next row, or to the heading once the list is empty, and a `ConfirmDialog` that removed the row hands focus there as it closes. After "Undo", put focus back on what returned: give each row `data-row={id}`, and pass `restored: () => focusWhenBack(id)` to `toastUndo`.

### Lists that grow

**Every list has an end**: it has pages, or a limit and a search, or it stays short for a reason that can be written down. The "Lists that grow" page in Storybook (`src/stories/ListsThatGrow.mdx`) shows each. `src/lists-that-grow.spec.ts` fails on a read model's method that answers with a list and takes neither a page nor a limit, unless it is listed there with its reason.

1. **A list that grows as people use the app has pages**, newest first, of `PAGE_SIZE` (50). The read model's method takes a `PageRequest` and reads it with `slicePage` (`src/lib/server/db/paging.ts`), the query calls `readPage` (`src/lib/server/shared/paging.ts`), the remote function takes `pageSchema` (`src/lib/paging.schema.ts`), and the page calls it with `pageIn(page.url)` and puts a `PageLinks` under the list. `src/lib/server/notes/` is the example, and `pnpm make:feature` starts a list this way.
2. **A page is found by a cursor, not a number**: the id of a row, since ids are in the order rows were made. Do not order by a `created_at` the database fills in: it counts microseconds, which a JavaScript date loses, so rows would be skipped. A workspace table's index is on `(organization_id, id)`.
3. **The page and the search are in the address.** Nothing loads by itself as people scroll.
4. **A list people look one thing up in has a search**, as `src/routes/(staff)/staff/users/` does. If it shows only the first matches, it says so.
5. **"Nothing found" is not "nothing yet"**, and each offers a way on. The first repeats the search, says what to try, and offers to clear it. The second says what will appear, with the way to add the first in reach: a form on the page, or a button to where it starts.
6. **A change on a page with a list names the list it wants back**, because only the browser knows which page of it is on screen: `form.submit().updates(getNotes(place))`, and in the handler `await requested(getNotes, 5).refreshAll()`. After adding something from an older page, go to the newest, where it is.

### Telling people things

**Say it where they are looking, for as long as it matters.** The "Telling people things" page in Storybook (`src/stories/TellingPeopleThings.mdx`) shows each case. `src/telling-people-things.spec.ts` fails on an Alert that does not say whether it is urgent, and `pnpm lint` rejects `toast.error` in pages and components, which use `toastFailure`.

| What to say                      | Where                                    | How                                   |
| -------------------------------- | ---------------------------------------- | ------------------------------------- |
| What they just did worked        | A toast, which goes by itself            | `toast.success`                       |
| What they just did can be undone | A toast with "Undo", until it is closed  | `toastUndo` ("Deleting and undoing")  |
| What they just did failed        | A toast, until it is closed              | `toastFailure`                        |
| One field is wrong               | Beside the field                         | `FormField`'s `issues`                |
| The form as a whole was refused  | At the top of the form, read out at once | A line with `role="alert"`            |
| Something is true of the page    | An Alert at the top, while it is true    | `Alert` with `role="status"`          |
| One section could not load       | In that section, with "Try again"        | `SlowSection` ("Waiting and failure") |
| The page cannot be shown         | The error page                           | `error()` in the server code          |

1. **A toast is for the result of what they just did**, and is never the only place for something they need later.
2. **A message about one thing goes beside it**: a field's mistake beside the field, a section's failure in the section.
3. **An Alert is for a state, not an event.** It stays while it is true, such as a link that has expired. Give it `role="status"`, or `role="alert"` only when it stops them from going on, since that interrupts a screen reader.
4. **Say each thing once**: not a toast and an Alert for the same thing.

### Status and colour

**A Badge names a role or a state, and each colour means one thing on every page.** The "Status and colour" page in Storybook (`src/stories/StatusAndColour.mdx`) shows them. `src/status-and-colour.spec.ts` fails on a badge in another colour, or one that is a link or a button.

| Badge                | Means                                           | Such as               |
| -------------------- | ----------------------------------------------- | --------------------- |
| Filled (`default`)   | The strongest standing in a set                 | Owner                 |
| Grey (`secondary`)   | A standing or state worth noticing              | Admin, Staff, Waiting |
| Outlined (`outline`) | The usual one, or not done yet                  | Member, Unverified    |
| Red (`destructive`)  | Gone wrong, or taken away, and someone must act | Not delivered, Banned |

1. **The word says it; the colour helps.** A badge always has text, so it reads the same without colour, in either theme and to a screen reader.
2. **Roles are nouns and states short adjectives**: "Owner", "Waiting", "Not delivered". Never a verb, which reads as a button.
3. **Red is for something wrong.** There is no green or amber: a state that is fine needs no colour, and a new colour needs a token in both themes, which is asked for first (Design rule 1).
4. **Keep the states few**, and show only those that tell people something. A row usually has none.
5. **A badge is never a link or a button.** To act on something, put a Button beside it.

### Things people cannot do

**Hide what their role never allows; switch off, and explain, what they could do once something changes.** The "Things people cannot do" page in Storybook (`src/stories/ThingsPeopleCannotDo.mdx`) shows both. `src/things-people-cannot-do.spec.ts` fails on a control switched off without its reason, unless it is switched off while it is being sent, and then on a button without a `Spinner` to say so, unless it is listed there with the reason it needs none.

1. **Not for their role: nothing.** No button, menu item or sidebar link for what their role never allows, such as a member removing someone. The query says what to offer (`canRemove`, from the domain's policy), and the page shows only that. A reason such as "Only admins can do this" tells them nothing they can act on.
2. **Not yet: switched off, with the reason.** When something else has to change first, such as making someone else an owner before leaving, the control stays in its place, switched off, and the reason beside it says what would make it possible: "Make someone else an owner first", not "You cannot do this". Link the reason to the control with `aria-describedby`, so a screen reader reads it with the control. `delete-account.svelte` and the workspace switcher's "Leave workspace" are the examples.
3. **Never because of what is in a form's fields.** A form's button stays enabled, except while it is being sent ("App shell").
4. **The server checks again.** What a page shows decides nothing: the use case checks the permission itself (Architecture rules 13 and 14).

### Waiting and failure

What people see while they wait, and when something fails, depends on what they are waiting for, and is the same everywhere. The "Waiting and failure" page in Storybook (`src/stories/WaitingAndFailure.mdx`) shows each case.

| Situation                                                 | What they see                                                          | How                                   |
| --------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------- |
| Moving to another page                                    | The old page stays, with a spinner in the header                       | The app shell does it                 |
| Sending a form                                            | A spinner in its button                                                | `Spinner` while the form is `pending` |
| A change whose result is predictable                      | The result at once, undone if it fails                                 | `withOverride`, and `toastFailure`    |
| Nothing to show yet                                       | What will appear there                                                 | `Empty`                               |
| One section that usually takes longer than about a second | A skeleton as tall as its content, while the rest of the page is ready | `SlowSection`                         |
| One section that failed                                   | What failed and "Try again", in that section only                      | `SlowSection`                         |
| Updating a slow section                                   | What is there stays, with a small "Updating…"                          | `SlowSection`                         |

`pnpm lint` rejects a `pending` snippet, a skeleton outside a `SlowSection` and one made by hand, and `src/lint-rules.spec.ts` checks that it does. It cannot tell whether a section is slow, or whether a story is missing.

1. **Await a page's data; a skeleton is only for a section that is slow.** The server sends what is awaited as part of the page. A `pending` snippet or a skeleton would make it send a placeholder instead.
2. **A slow section is a `SlowSection`** (`src/lib/components/loading/slow-section.svelte`), given its query without `await`: `<SlowSection title={m.report_heading()} query={getReport({ month })}>`, with the placeholder in its `skeleton` snippet and the content in its `children` snippet, which gets the data. Write the data's type there, `{#snippet children(report: Report)}`, because lint cannot work it out. The query runs in the browser only, so a visitor without JavaScript never sees that data. When the query's argument changes, what is there stays until the new data arrives.
3. **A skeleton comes from `src/lib/components/loading/`**: `ListSkeleton` for a list of Items (with or without an avatar, description and button), `TableSkeleton` for a Table, `CardSkeleton` for a Card, repeated in the page's own grid, and `ProfileSkeleton` for a large avatar beside a name. A form never has one: it arrives with the page. If none has the right shape, add one there, built from the same components as the content with `SkeletonText` for each line of text, and a story in `src/stories/Skeletons.stories.svelte`. Never make one for a single page.
4. **A skeleton is as tall as what replaces it**, so that nothing moves. Give it the number of rows there usually are. If that varies a lot, put the section last on the page. Clamp text that can be any length, such as a summary, to the lines the skeleton has (`line-clamp-2`). The story of a slow section calls `expectSteadyHeight` (`src/stories/steady-height.ts`), which fails if the two differ.
5. **A screen designed in Storybook has a story for each state it can be in**: with its usual data, with nothing yet, and, if it has a slow section, loading and failed. `FakeQuery` (`src/stories/fake-query.svelte.ts`) stands in for the query.

### Accessibility

The app aims at WCAG 2.2 AA. Stories check every component with axe in both themes; `src/routes/accessibility.e2e.ts` checks what needs the whole page.

1. **Less motion when it is asked for.** Someone whose system asks for reduced motion gets fades instead of zooms and slides, from one rule in `src/routes/layout.css`: nothing grows, shrinks, slides or turns, except the spinner. A new animation built from tw-animate-css classes is covered by it; one built another way needs adding there.
2. **A field in error says so to screen readers.** `FormField` marks its control `aria-invalid` and links its errors with `aria-describedby`. An error that appears as someone leaves a field is read out once, through `announce` (`src/lib/announce.ts`) and the live region in the root layout, since they are already in the next field; while they type, nothing is said. Use `announce` only for what nothing else says: a toast or an Alert announces itself.
3. **The first Tab skips the sidebar.** The app shell starts with a "Skip to content" link, hidden until it has focus, that moves focus to the page (`<main>`), so a keyboard user does not tab through the sidebar on every page.
4. **The tab's title says where they are**, since a screen reader reads it out as each page loads: a list not on its newest page passes `older` to `Page` ("Notes, older page"), and a searched list passes `search` ("Users matching “ann”").
5. **Every page meets WCAG 2.2 AA as axe sees it**, in both themes, signed in, signed out and as staff, including targets of at least 24 by 24 pixels (2.5.8). A new page goes in the lists in `src/routes/accessibility.e2e.ts`. Axe cannot judge everything: whether a heading describes its section, or whether an order makes sense, still needs reading.

### Component catalogue

Every component the shadcn-svelte CLI can add. The ones already in the project are the folders in `src/lib/components/ui/`. Each has a docs page at `https://shadcn-svelte.com/docs/components/<name>.md`; read it before proposing a component you have not used.

<!-- ui-catalog:start -->

Generated by `pnpm ui:catalog` on 2026-12-14. Do not edit by hand.

**Layout & Navigation**

- `accordion`: A vertically stacked set of interactive headings that each reveal a section of content.
- `breadcrumb`: Displays the path to the current resource using a hierarchy of links.
- `navigation-menu`: A collection of links for navigating websites.
- `resizable`: Accessible resizable panel groups and layouts with keyboard support.
- `scroll-area`: Augments native scroll functionality for custom, cross-browser styling.
- `separator`: Visually or semantically separates content.
- `sidebar`: A composable, themeable and customizable sidebar component.
- `tabs`: A set of layered sections of content—known as tab panels—that are displayed one at a time.

**Feedback & Status**

- `alert`: Displays a callout for user attention.
- `badge`: Displays a badge or a component that looks like a badge.
- `empty`: Use the Empty component to display an empty state.
- `progress`: Displays an indicator showing the completion progress of a task, typically displayed as a progress bar.
- `skeleton`: Use to show a placeholder while content is loading.
- `sonner`: An opinionated toast component for Svelte.
- `spinner`: An indicator that can be used to show a loading state.

**Overlays & Dialogs**

- `alert-dialog`: A modal dialog that interrupts the user with important content and expects a response.
- `command`: Command menu for search and quick actions.
- `context-menu`: Displays a menu of actions triggered by a right click.
- `dialog`: A window overlaid on either the primary window or another dialog window, rendering the content underneath inert.
- `drawer`: A drawer component for Svelte.
- `dropdown-menu`: Displays a menu to the user — such as a set of actions or functions — triggered by a button.
- `hover-card`: For sighted users to preview content available behind a link.
- `menubar`: A visually persistent menu common in desktop applications that provides quick access to a consistent set of commands.
- `popover`: Displays rich content in a portal, triggered by a button.
- `sheet`: Extends the Dialog component to display content that complements the main content of the screen.
- `tooltip`: A popup that displays information related to an element when the element receives keyboard focus or the mouse hovers over it.

**Display & Media**

- `aspect-ratio`: Displays content within a desired ratio.
- `attachment`: Displays a file or image attachment with media, metadata, upload state, and actions.
- `avatar`: An image element with a fallback for representing the user.
- `bubble`: Displays conversational content in a message bubble. Supports variants, alignment, grouping, reactions, and collapsible content.
- `card`: Displays a card with header, content, and footer.
- `carousel`: A carousel with motion and swipe built using Embla.
- `chart`: Beautiful charts. Built using LayerChart. Copy and paste into your apps.
- `item`: A versatile component for displaying content with media, title, description, and actions.
- `kbd`: Used to display textual user input from keyboard.
- `marker`: Displays an inline status, system note, bordered row, or labeled separator in a conversation.
- `message`: Displays a message in a conversation, with optional avatar, header, footer, and alignment.
- `table`: A responsive table component.

**Form & Input**

- `button`: Displays a button or a component that looks like a button.
- `button-group`: A container that groups related buttons together with consistent styling.
- `calendar`: A calendar component that allows users to select a date or a range of dates.
- `checkbox`: A control that allows the user to toggle between checked and not checked.
- `field`: Combine labels, controls, and help text to compose accessible form fields and grouped inputs.
- `input`: A text input component for forms and user data entry with built-in styling and accessibility features.
- `input-group`: Add addons, buttons, and helper content to inputs.
- `input-otp`: Accessible one-time password component with copy-paste functionality.
- `label`: Renders an accessible label associated with controls.
- `native-select`: A styled native HTML select element with consistent design system integration.
- `radio-group`: A set of checkable buttons—known as radio buttons—where no more than one of the buttons can be checked at a time.
- `select`: Displays a list of options for the user to pick from—triggered by a button.
- `slider`: An input where the user selects a value from within a given range.
- `switch`: A control that allows the user to toggle between checked and not checked.
- `textarea`: Displays a form textarea or a component that looks like a textarea.

**Misc**

- `code-block`: Displays code, terminal output and diffs with an optional header, line numbers and a copy button.
- `collapsible`: An interactive component which expands/collapses a panel.
- `message-scroller`: A chat scroll container that anchors turns, opens saved transcripts, follows streamed responses, loads history without jumping, and jumps to any message.
- `pagination`: Pagination with page navigation, next and previous links.
- `questionnaire`: A multi-step questionnaire with single-choice, multiple-choice, freeform, and skippable questions.
- `range-calendar`: A calendar component that allows users to select a range of dates.
- `toggle`: A two-state button that can be either on or off.
- `toggle-group`: A set of two-state buttons that can be toggled on or off.
- `trace`: The building block for reasoning, tool calls, sources and more.

**Documented but not installable by name** (recipes built from the components above, or not in the registry): `combobox`, `data-table`, `date-picker`, `typography`.

<!-- ui-catalog:end -->

### Where components live

| Level                | Location                              | Contents                                                                                    |
| -------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------- |
| Primitives           | `src/lib/components/ui/`              | Generic building blocks that know nothing about the app. Added with the shadcn-svelte CLI.  |
| Shared compositions  | `src/lib/components/<area>/`          | App-specific components built from primitives and used on more than one page, e.g. `auth/`. |
| Page-specific pieces | next to the route in `src/routes/...` | Components used by a single page.                                                           |

- Dependencies point one way: pages use compositions and primitives, compositions use primitives, primitives use nothing from the app except its text (`#lib/paraglide`) and the locale for dates and numbers (`#lib/format.ts`; see "Text and languages").
- A new component starts next to its route and moves to `src/lib/components/<area>/` when a second page needs it.
- Shared compositions get a story in `src/stories/`. Page-specific pieces usually do not need one.
- A primitive that does not come from shadcn-svelte may be added to `ui/` only when the user explicitly approves it. It must be generic, use token classes only, have a story with every variant, and use a name the shadcn-svelte CLI does not.

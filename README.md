# shark

A SvelteKit app (Svelte 5, TypeScript) with Tailwind CSS, Drizzle ORM on Postgres, Better Auth, Paraglide i18n, and Storybook.

## Setup

Requires Node 22+ and pnpm.

```sh
pnpm install
cp .env.example .env   # then fill in ORIGIN and BETTER_AUTH_SECRET
pnpm db:start          # Postgres in Docker, on 127.0.0.1:5432
pnpm db:push           # apply the schema to the local database
pnpm dev
```

## Scripts

| Command              | What it does                                             |
| -------------------- | -------------------------------------------------------- |
| `pnpm dev`           | Start the dev server                                     |
| `pnpm build`         | Production build (Node adapter), output in `build/`      |
| `pnpm build:analyze` | Build, then serve Vite DevTools to inspect the bundle    |
| `pnpm preview`       | Serve the production build                               |
| `pnpm check`         | Type-check with `svelte-check`                           |
| `pnpm lint`          | Prettier and ESLint                                      |
| `pnpm format`        | Format with Prettier                                     |
| `pnpm test:unit`     | Vitest (server, browser component, and Storybook tests)  |
| `pnpm test:e2e`      | Playwright end-to-end tests against the production build |
| `pnpm storybook`     | Storybook on http://localhost:6006                       |
| `pnpm db:generate`   | Generate SQL migrations from the Drizzle schema          |
| `pnpm db:migrate`    | Run migrations                                           |
| `pnpm db:studio`     | Open Drizzle Studio                                      |
| `pnpm auth:schema`   | Regenerate `src/lib/server/db/auth.schema.ts`            |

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
- `src/lib/auth.remote.ts` — server functions for sign-in, sign-up and sign-out
- `src/lib/server/` — server-only code: database (`db/`) and auth (`auth.ts`)
- `src/env.ts` — declared environment variables
- `messages/` — translation messages, compiled by Paraglide into `src/lib/paraglide/`

## Recreating the scaffold

This project was generated with:

```sh
pnpm dlx sv@1.7.1 create --template minimal --types ts --add prettier eslint vitest="usages:unit,component" playwright="demo:no" tailwindcss="plugins:none" enhanced-img devtools="plugins:rolldown,vite,vitest,oxc" drizzle="database:postgresql+postgresql:postgres.js+docker:yes" sveltekit-adapter="adapter:node" paraglide="languageTags:en+demo:no" storybook experimental="features:async,remoteFunctions" ai-tools="ide:claude-code+delivery:tools+tools:mcp,svelte-code-writer,svelte-core-bestpractices,svelte-file-editor+mcpSetup:local+agentsMd:yes+optInSkills:none" better-auth="demo:none" --install pnpm shark
```

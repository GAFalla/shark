## Project Configuration

- **Language**: TypeScript
- **Package Manager**: pnpm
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

## Access rules

The app is private by default. Two checks enforce this, and each covers what the other cannot. These are hard requirements, and `pnpm lint` enforces the first.

1. **Every remote function states who may call it.** In a `*.remote.ts` file, every export has the form `export const name = query|form|command(…, authed(handler))` or `…anonymous(handler)`, with both wrappers imported from `#lib/server/access.ts`. `authed` refuses callers without a session with a 401 and passes the signed-in user to the handler as its first argument. `anonymous` marks a function as public on purpose. Never use an `eslint-disable` comment to skip this rule: `anonymous` is the escape hatch.
2. **Every route is private unless it is in `src/routes/(public)/`.** The route guard in `src/hooks.server.ts` redirects signed-out visitors to `/sign-in` and signed-in visitors away from the public pages. It covers pages, load functions and `+server.ts` endpoints. It does not cover remote functions, because a remote call reports its page in a header the client controls. Never prerender a private route: prerendered pages skip the guard.
3. **`authed` only proves who the caller is.** A handler that reads or changes something a user owns must also check that this user may do so.
4. **Read the user from `event.locals.user`.** The session is looked up once per request in `src/hooks.server.ts`. Do not call `auth.api.getSession` anywhere else.
5. **Anything a signed-out visitor can trigger goes through `callAuth`** in `src/lib/server/auth.ts`, not `auth.api.*`. Better Auth only rate-limits requests that pass through its handler. Its HTTP endpoints (`/api/auth/*`) are deliberately not mounted, and `callAuth` relies on that to trust the client address it sends. Ask before mounting them.

---

## Design rules

The UI is built from shadcn-svelte components in `src/lib/components/ui/` and design tokens in `src/routes/layout.css`. These rules are hard requirements, and `pnpm lint` enforces most of them.

1. **Token names only.** Style with theme classes such as `bg-primary`, `text-muted-foreground` and `border-border`. Tailwind's default colour palette is removed, so `bg-blue-600` does not exist. Never use arbitrary values (`p-[13px]`, `text-[#333]`), inline `style` attributes or `<style>` blocks outside `src/lib/components/ui/`.
   The same applies to the role tokens for typography (`text-display`, `text-heading`, `text-subheading`, `text-body`, `text-caption`), elevation (`shadow-raised`, `shadow-overlay`, `shadow-modal`), stacking (`z-raised`, `z-sticky`, `z-overlay`, `z-toast`) and motion (`duration-fast`, `duration-base`, `duration-slow`, `ease-standard`): outside `src/lib/components/ui/`, use the role, never the raw step (`text-sm`, `shadow-md`, `z-50`, `duration-200`). Spacing uses steps 0, 1, 2, 3, 4, 6, 8, 12 and 16 or the layout tokens `field`, `stack`, `gutter` and `section` (for example `gap-field`, `gap-stack`, `p-gutter`). The roles are defined, with the reasoning for each value, in `src/routes/layout.css`. A new role must also be registered in `src/lib/utils.ts`.
2. **Never hand-roll a component.** Do not write raw `<button>`, `<input>`, `<textarea>`, `<label>`, `<select>` or `<dialog>` elements outside `src/lib/components/ui/`, and do not build a look-alike from `<div>`s. Use the existing component.
3. **If no component fits, stop and ask.** The usual answer is to add one with `pnpm dlx shadcn-svelte@latest add <name>`, not to build one. New tokens are added in `src/routes/layout.css`, and only when asked.
4. **Every component has a story.** When a component is added or its variants change, add or update `src/stories/<Name>.stories.svelte` so every variant is shown. Stories run as tests, and accessibility violations fail them.
5. **Light mode only.** Do not add `dark:` classes in pages. The components carry them, but no dark theme is defined yet.
6. **Escape hatch.** If a rule truly cannot be followed, use an `eslint-disable-next-line <rule>` comment with a reason after `--`. Never disable a rule for a whole file.

Import components with the `#lib` alias, for example `import { Button } from '#lib/components/ui/button/index.js'`. `$lib` does not exist in this project.

### Where components live

| Level                | Location                              | Contents                                                                                    |
| -------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------- |
| Primitives           | `src/lib/components/ui/`              | Generic building blocks that know nothing about the app. Added with the shadcn-svelte CLI.  |
| Shared compositions  | `src/lib/components/<area>/`          | App-specific components built from primitives and used on more than one page, e.g. `auth/`. |
| Page-specific pieces | next to the route in `src/routes/...` | Components used by a single page.                                                           |

- Dependencies point one way: pages use compositions and primitives, compositions use primitives, primitives use nothing from the app.
- A new component starts next to its route and moves to `src/lib/components/<area>/` when a second page needs it.
- Shared compositions get a story in `src/stories/`. Page-specific pieces usually do not need one.
- A primitive that does not come from shadcn-svelte may be added to `ui/` only when the user explicitly approves it. It must be generic, use token classes only, have a story with every variant, and use a name the shadcn-svelte CLI does not.

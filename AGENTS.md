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
3. **Use the best-fitting shadcn-svelte component, installed or not.** Before building any piece of UI, check the component catalogue below against what is installed in `src/lib/components/ui/`. If a component that is not installed would do the job better than making do with an installed one, stop and ask to add it, and name it. Do not install one unasked, and do not settle for a poorer fit without saying so. Components are added with `pnpm dlx shadcn-svelte@latest add <name>`. If nothing in the catalogue fits either, stop and ask; do not build one. New tokens are added in `src/routes/layout.css`, and only when asked.
4. **Every component has a story.** When a component is added or its variants change, add or update `src/stories/<Name>.stories.svelte` so every variant is shown. Stories run as tests, and accessibility violations fail them.
5. **Light mode only.** Do not add `dark:` classes in pages. The components carry them, but no dark theme is defined yet.
6. **Escape hatch.** If a rule truly cannot be followed, use an `eslint-disable-next-line <rule>` comment with a reason after `--`. Never disable a rule for a whole file.

Import components with the `#lib` alias, for example `import { Button } from '#lib/components/ui/button/index.js'`. `$lib` does not exist in this project.

### Component catalogue

Every component the shadcn-svelte CLI can add. The ones already in the project are the folders in `src/lib/components/ui/`. Each has a docs page at `https://shadcn-svelte.com/docs/components/<name>.md`; read it before proposing a component you have not used.

<!-- ui-catalog:start -->

Generated by `pnpm ui:catalog` on 2026-11-30. Do not edit by hand.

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
- `avatar`: An image element with a fallback for representing the user.
- `card`: Displays a card with header, content, and footer.
- `carousel`: A carousel with motion and swipe built using Embla.
- `chart`: Beautiful charts. Built using LayerChart. Copy and paste into your apps.
- `data-table`: Powerful table and datagrids built using TanStack Table.
- `item`: A versatile component for displaying content with media, title, description, and actions.
- `kbd`: Used to display textual user input from keyboard.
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

- `collapsible`: An interactive component which expands/collapses a panel.
- `pagination`: Pagination with page navigation, next and previous links.
- `range-calendar`: A calendar component that allows users to select a range of dates.
- `toggle`: A two-state button that can be either on or off.
- `toggle-group`: A set of two-state buttons that can be toggled on or off.

**Other**

- `form`: No entry in the docs index. Read its docs page before proposing it.

**Documented but not installable by name** (recipes built from the components above, or not in the registry): `attachment`, `bubble`, `code-block`, `combobox`, `date-picker`, `marker`, `message`, `message-scroller`, `questionnaire`, `trace`, `typography`.

<!-- ui-catalog:end -->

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

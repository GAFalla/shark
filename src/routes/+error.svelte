<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import AdminConsoleShell from '#lib/components/app/admin-console-shell.svelte';
	import WorkspaceShell from '#lib/components/app/workspace-shell.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getShell } from '#lib/shell.remote.ts';
	import { getTheme } from '#lib/theme.remote.ts';

	// What to say for the errors a visitor is likely to meet. Anything else shows the error's own
	// message. An unexpected error also has a reference (src/lib/server/unexpected-error.ts),
	// which the server logged it under.
	const known: Record<number, { title: string; message: string }> = {
		401: { title: m.error_unauthorized_title(), message: m.error_unauthorized_message() },
		403: { title: m.error_forbidden_title(), message: m.error_forbidden_message() },
		404: { title: m.error_not_found_title(), message: m.error_not_found_message() }
	};

	const details = $derived(
		known[page.status] ?? { title: m.error_generic_title(), message: page.error?.message ?? '' }
	);

	// Signed-in visitors see the error inside the app, with the sidebar to go elsewhere. This is
	// the only error page, so it covers every route, and errors from the route guard too.
	const shell = $derived(await getShell());
	const theme = $derived(await getTheme());
	// An error in the admin console keeps staff in its frame. Anyone else who tried an admin page
	// sees the error in their workspace, where they belong.
	const inAdminConsole = $derived(!!shell?.user.isStaff && !!page.route.id?.startsWith('/(staff)'));
</script>

<svelte:head>
	<title>{m.page_title({ page: details.title })}</title>
</svelte:head>

{#snippet reference()}
	{#if page.error?.reference}
		<p class="text-caption text-muted-foreground">
			{m.error_reference({ reference: page.error.reference })}
		</p>
	{/if}
{/snippet}

{#snippet action()}
	{#if page.status === 401}
		<!-- A full page load, so the server sees the missing session and shows the form. Signing in
			there comes back to this page. -->
		<Button
			href={resolve(
				`/(public)/sign-in?redirectTo=${encodeURIComponent(page.url.pathname + page.url.search)}`
			)}
			data-sveltekit-reload
		>
			{m.error_sign_in()}
		</Button>
	{:else}
		<Button href={resolve('/(app)')} data-sveltekit-reload>{m.error_home()}</Button>
	{/if}
{/snippet}

{#snippet inShell()}
	<header class="grid gap-1">
		<p class="text-caption text-muted-foreground">{m.error_heading({ status: page.status })}</p>
		<h1 class="text-heading">{details.title}</h1>
		<p class="text-body text-muted-foreground">{details.message}</p>
		{@render reference()}
	</header>
	<div>{@render action()}</div>
{/snippet}

{#if shell && inAdminConsole}
	<AdminConsoleShell user={shell.user} {theme}>{@render inShell()}</AdminConsoleShell>
{:else if shell}
	<WorkspaceShell user={shell.user} {theme} workspaces={shell.workspaces}>
		{@render inShell()}
	</WorkspaceShell>
{:else}
	<main class="mx-auto flex min-h-dvh max-w-md items-center p-gutter">
		<Card.Root class="w-full">
			<Card.Header>
				<p class="text-caption text-muted-foreground">{m.error_heading({ status: page.status })}</p>
				<h1 class="text-heading">{details.title}</h1>
				<Card.Description>{details.message}</Card.Description>
				{@render reference()}
			</Card.Header>
			<Card.Footer class="gap-2">{@render action()}</Card.Footer>
		</Card.Root>
	</main>
{/if}

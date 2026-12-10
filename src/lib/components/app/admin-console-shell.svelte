<script lang="ts">
	import type { Snippet } from 'svelte';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ShieldUserIcon from '@lucide/svelte/icons/shield-user';
	import UserRoundSearchIcon from '@lucide/svelte/icons/user-round-search';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import type { Theme } from '#lib/theme.ts';
	import AppShell from './app-shell.svelte';

	// The shell of the admin console: the pages for the people who run the app (staff), about the
	// app as a whole rather than any one workspace. It looks apart on purpose, so staff always
	// know where they are, has no workspace switcher, and leads back to the workspace they were
	// working in.

	let {
		user,
		theme,
		children
	}: {
		/** From getUser() in src/lib/auth.remote.ts. */
		user: { name: string; email: string; workspace: { name: string } };
		theme: Theme;
		children: Snippet;
	} = $props();

	// The admin console's pages. Add an admin page here; the first is where the console opens.
	const links = [
		{ href: resolve('/(staff)/staff/users'), label: m.nav_admin_users(), icon: UserRoundSearchIcon }
	];

	const exits = $derived([
		{
			href: resolve('/(app)'),
			label: m.nav_back_to_workspace({ workspace: user.workspace.name }),
			icon: ArrowLeftIcon
		}
	]);
</script>

<AppShell {user} {theme} nav={{ label: m.nav_admin_console(), links }} {exits}>
	{#snippet header()}
		<!-- Only says where the visitor is: there is nothing to choose, so it is not a control and
			does not look like one. Its height matches the workspace switcher's. -->
		<p class="flex h-12 items-center gap-2 p-2">
			<span class="grid flex-1">
				<span class="text-subheading">{m.app_name()}</span>
				<span class="truncate text-caption text-muted-foreground">{m.nav_admin_console()}</span>
			</span>
			<ShieldUserIcon class="size-4" aria-hidden="true" />
		</p>
	{/snippet}
	{@render children()}
</AppShell>

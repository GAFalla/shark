<script lang="ts">
	import type { Snippet } from 'svelte';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import NotebookTextIcon from '@lucide/svelte/icons/notebook-text';
	import ShieldUserIcon from '@lucide/svelte/icons/shield-user';
	import { resolve } from '$app/paths';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { Theme } from '#lib/theme.ts';
	import AppShell from './app-shell.svelte';

	// The shell of the staff area: the pages for the people who run the app, across every
	// workspace. It has no workspace switcher, because nothing here belongs to a workspace, and a
	// way back to the workspace the staff member was working in.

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

	// The staff area's pages. Add a staff page here.
	const links = [
		{ href: resolve('/(staff)/staff/users'), label: m.nav_staff_users(), icon: ShieldUserIcon },
		{ href: resolve('/(staff)/staff/notes'), label: m.nav_staff_notes(), icon: NotebookTextIcon }
	];

	const exits = $derived([
		{
			href: resolve('/(app)'),
			label: m.nav_back_to_workspace({ workspace: user.workspace.name }),
			icon: ArrowLeftIcon
		}
	]);
</script>

<AppShell {user} {theme} nav={{ label: m.nav_staff(), links }} {exits}>
	{#snippet header()}
		<Sidebar.MenuButton size="lg">
			{#snippet child({ props })}
				<a href={resolve('/(staff)/staff/users')} {...props}>
					<span class="grid flex-1 text-left">
						<span class="text-subheading">{m.app_name()}</span>
						<span class="truncate text-caption text-muted-foreground">{m.nav_staff_area()}</span>
					</span>
					<ShieldUserIcon class="ml-auto" />
				</a>
			{/snippet}
		</Sidebar.MenuButton>
	{/snippet}
	{@render children()}
</AppShell>

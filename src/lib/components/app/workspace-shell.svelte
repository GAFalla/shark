<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import HistoryIcon from '@lucide/svelte/icons/history';
	import HouseIcon from '@lucide/svelte/icons/house';
	import ShieldUserIcon from '@lucide/svelte/icons/shield-user';
	import StickyNoteIcon from '@lucide/svelte/icons/sticky-note';
	import UsersIcon from '@lucide/svelte/icons/users';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import type { Theme } from '#lib/theme.ts';
	import AppShell, { type ShellLink } from './app-shell.svelte';
	import WorkspaceSwitcher from './workspace-switcher.svelte';

	// The shell of a workspace's pages: the workspace switcher on top, and only pages of the
	// workspace being worked in. Staff reach the admin console from the account menu, since being
	// staff is a role of the person, not of the workspace.

	let {
		user,
		theme,
		workspaces,
		children
	}: {
		/** From getUser() in src/lib/auth.remote.ts. */
		user: { name: string; email: string; isStaff: boolean; sections: string[] };
		theme: Theme;
		/** The user's workspaces, from getWorkspaces() in src/lib/workspaces.remote.ts. */
		workspaces: {
			list: ComponentProps<typeof WorkspaceSwitcher>['workspaces'];
			canCreate: boolean;
			leave: ComponentProps<typeof WorkspaceSwitcher>['leave'];
		};
		children: Snippet;
	} = $props();

	// The workspace's pages. Add a page here when it should be reachable from everywhere in the
	// workspace. Each shows only to those who may open its section
	// (src/lib/server/page-permissions.ts).
	const links = $derived(
		[
			{ section: '/(app)', href: resolve('/(app)'), label: m.nav_home(), icon: HouseIcon },
			{
				section: '/(app)/notes',
				href: resolve('/(app)/notes'),
				label: m.nav_notes(),
				icon: StickyNoteIcon
			},
			{
				section: '/(app)/members',
				href: resolve('/(app)/members'),
				label: m.nav_members(),
				icon: UsersIcon
			},
			{
				section: '/(app)/activity',
				href: resolve('/(app)/activity'),
				label: m.nav_activity(),
				icon: HistoryIcon
			}
		].filter((link) => user.sections.includes(link.section))
	);

	const accountLinks: ShellLink[] = $derived(
		user.isStaff
			? [
					{
						href: resolve('/(staff)/staff/users'),
						label: m.nav_admin_console(),
						icon: ShieldUserIcon
					}
				]
			: []
	);
</script>

<AppShell {user} {theme} nav={{ label: m.nav_main(), links }} {accountLinks}>
	{#snippet header()}
		<WorkspaceSwitcher
			workspaces={workspaces.list}
			canCreate={workspaces.canCreate}
			leave={workspaces.leave}
		/>
	{/snippet}
	{@render children()}
</AppShell>

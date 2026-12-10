<script lang="ts">
	import NotebookTextIcon from '@lucide/svelte/icons/notebook-text';
	import ShieldUserIcon from '@lucide/svelte/icons/shield-user';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getUser } from '#lib/auth.remote.ts';
	import AppShell from '#lib/components/app/app-shell.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getTheme } from '#lib/theme.remote.ts';
	import { getWorkspaces } from '#lib/workspaces.remote.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const user = $derived(await getUser());
	const theme = $derived(await getTheme());
	const workspaces = $derived(await getWorkspaces());

	// The staff area's pages. The sidebar stays the workspace's, so the area says what it covers
	// and lists its own pages above each one. Add a staff page here.
	const links = [
		{ href: resolve('/(staff)/staff/users'), label: m.nav_staff_users(), icon: ShieldUserIcon },
		{ href: resolve('/(staff)/staff/notes'), label: m.nav_staff_notes(), icon: NotebookTextIcon }
	];
</script>

<AppShell {user} {theme} {workspaces}>
	<div class="grid gap-3 border-b border-border pb-4">
		<p class="flex items-center gap-2 text-caption text-muted-foreground">
			<ShieldUserIcon class="size-4" aria-hidden="true" />
			{m.staff_area_scope()}
		</p>
		<nav aria-label={m.nav_staff()} class="flex flex-wrap gap-2">
			{#each links as link (link.href)}
				{const current = $derived(page.url.pathname === link.href)}
				<Button
					href={link.href}
					size="sm"
					variant={current ? 'secondary' : 'ghost'}
					aria-current={current ? 'page' : undefined}
				>
					<link.icon />
					{link.label}
				</Button>
			{/each}
		</nav>
	</div>
	{@render children()}
</AppShell>

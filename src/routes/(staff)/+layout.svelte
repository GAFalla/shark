<script lang="ts">
	import { getUser } from '#lib/auth.remote.ts';
	import AppShell from '#lib/components/app/app-shell.svelte';
	import { getTheme } from '#lib/theme.remote.ts';
	import { getWorkspaces } from '#lib/workspaces.remote.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// The same shell as a workspace's pages: on a staff page it is in staff mode.
	const user = $derived(await getUser());
	const theme = $derived(await getTheme());
	const workspaces = $derived(await getWorkspaces());
</script>

<AppShell {user} {theme} {workspaces}>
	{@render children()}
</AppShell>

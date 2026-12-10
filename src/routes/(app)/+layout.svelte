<script lang="ts">
	import { getUser } from '#lib/auth.remote.ts';
	import WorkspaceShell from '#lib/components/app/workspace-shell.svelte';
	import { getTheme } from '#lib/theme.remote.ts';
	import { getWorkspaces } from '#lib/workspaces.remote.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const user = $derived(await getUser());
	const theme = $derived(await getTheme());
	const workspaces = $derived(await getWorkspaces());
</script>

<WorkspaceShell {user} {theme} {workspaces}>
	{@render children()}
</WorkspaceShell>

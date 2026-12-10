<script lang="ts">
	import { getUser } from '#lib/auth.remote.ts';
	import AdminConsoleShell from '#lib/components/app/admin-console-shell.svelte';
	import { getTheme } from '#lib/theme.remote.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const user = $derived(await getUser());
	const theme = $derived(await getTheme());
</script>

<AdminConsoleShell {user} {theme}>
	{@render children()}
</AdminConsoleShell>

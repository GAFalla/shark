<script lang="ts">
	import { getUser } from '#lib/auth.remote.ts';
	import AppShell from '#lib/components/app/app-shell.svelte';
	import { getTheme } from '#lib/theme.remote.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const user = $derived(await getUser());
	const theme = $derived(await getTheme());
</script>

<AppShell {user} {theme}>
	{@render children()}
</AppShell>

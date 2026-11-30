<script lang="ts">
	import { getUser } from '#lib/auth.remote.ts';
	import AppShell from '#lib/components/app/app-shell.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const user = $derived(await getUser());
</script>

<AppShell {user}>
	{@render children()}
</AppShell>

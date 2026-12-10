<script lang="ts">
	import { getUser } from '#lib/auth.remote.ts';
	import StaffShell from '#lib/components/app/staff-shell.svelte';
	import { getTheme } from '#lib/theme.remote.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const user = $derived(await getUser());
	const theme = $derived(await getTheme());
</script>

<StaffShell {user} {theme}>
	{@render children()}
</StaffShell>

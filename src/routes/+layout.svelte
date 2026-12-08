<script lang="ts">
	import './layout.css';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import favicon from '#lib/assets/favicon.svg';
	import { m } from '#lib/paraglide/messages.js';
	import { getTheme } from '#lib/theme.remote.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const theme = $derived(await getTheme());

	// Marks the page as hydrated, so end-to-end tests wait for it before clicking: until then, a
	// button the server rendered does nothing (`goto` in playwright/fixtures.ts).
	const markHydrated = (body: HTMLElement) => {
		body.dataset.hydrated = '';
	};
</script>

<svelte:body {@attach markHydrated} />

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}

<Toaster {theme} containerAriaLabel={m.toast_region()} closeButtonAriaLabel={m.toast_close()} />

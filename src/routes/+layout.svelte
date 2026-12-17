<script lang="ts">
	import './layout.css';
	import { liveRegion } from '#lib/announce.ts';
	import UnsavedChangesDialog from '#lib/components/forms/unsaved-changes-dialog.svelte';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import favicon from '#lib/assets/favicon.svg';
	import { getTheme } from '#lib/theme.remote.ts';
	import { guardUnsavedChanges } from '#lib/unsaved-changes.svelte.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const theme = $derived(await getTheme());

	// Asks before leaving a page with a form whose changes are not sent yet.
	const unsaved = guardUnsavedChanges();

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

<UnsavedChangesDialog bind:open={unsaved.asking} goOn={unsaved.goOn} onleave={unsaved.leave} />

<Toaster {theme} />

<!-- What `announce` reads out to screen readers (src/lib/announce.ts). -->
<div class="sr-only" role="status" {@attach liveRegion}></div>

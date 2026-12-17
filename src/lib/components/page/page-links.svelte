<!--
@component
Leads to the newer and older pages of a list, under it. It shows nothing when the list fits on one
page. The Pagination component is for pages with numbers, which a list that grows does not have.

The guide under Patterns/Lists that grow shows it with a list.
-->

<script lang="ts">
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.js';
	import { m } from '#lib/paraglide/messages.js';

	interface Props {
		/** What these are pages of, for screen readers: "Pages of notes". */
		label: string;
		/** The cursors from the list's query, or null at either end. */
		newer: string | null;
		older: string | null;
	}
	let { label, newer, older }: Props = $props();

	/** This address with another page, keeping the rest of it, such as a search. */
	function pageAt(side: 'before' | 'after', cursor: string) {
		const others = [...page.url.searchParams].filter(
			([name]) => name !== 'before' && name !== 'after'
		);
		return `?${new URLSearchParams([...others, [side, cursor]])}`;
	}
</script>

{#if newer || older}
	<nav aria-label={label} class="flex justify-between gap-2">
		{#if newer}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- only the query changes, so it stays on this page -->
			<Button variant="outline" href={pageAt('after', newer)}>
				<ChevronLeftIcon />
				{m.list_newer()}
			</Button>
		{/if}
		{#if older}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- only the query changes, so it stays on this page -->
			<Button variant="outline" class="ml-auto" href={pageAt('before', older)}>
				{m.list_older()}
				<ChevronRightIcon />
			</Button>
		{/if}
	</nav>
{/if}

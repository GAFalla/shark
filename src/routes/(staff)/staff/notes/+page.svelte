<script lang="ts">
	import StickyNoteIcon from '@lucide/svelte/icons/sticky-note';
	import { page } from '$app/state';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import PageLinks from '#lib/components/page/page-links.svelte';
	import Page from '#lib/components/page/page.svelte';
	import { pageIn } from '#lib/paging.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getAllNotes } from './staff-notes.remote.ts';

	const list = $derived(await getAllNotes(pageIn(page.url)));
</script>

<Page title={m.staff_heading()} description={m.staff_description()} older={!!list.newer}>
	{#if list.notes.length}
		<Item.Group class="gap-2">
			{#each list.notes as note (note.id)}
				<Item.Root variant="outline" size="sm" role="listitem">
					<Item.Content>
						<Item.Title>{note.text}</Item.Title>
						<Item.Description>{note.owner}</Item.Description>
					</Item.Content>
				</Item.Root>
			{/each}
		</Item.Group>
		<PageLinks label={m.notes_pages()} newer={list.newer} older={list.older} />
	{:else}
		<Empty.Root>
			<Empty.Header>
				<Empty.Media variant="icon"><StickyNoteIcon /></Empty.Media>
				<Empty.Title>{m.staff_empty_title()}</Empty.Title>
				<Empty.Description>{m.staff_empty_description()}</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{/if}
</Page>

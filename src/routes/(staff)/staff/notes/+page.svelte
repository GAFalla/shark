<script lang="ts">
	import StickyNoteIcon from '@lucide/svelte/icons/sticky-note';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getAllNotes } from './staff-notes.remote.ts';

	const notes = $derived(await getAllNotes());
</script>

<svelte:head>
	<title>{m.page_title({ page: m.staff_heading() })}</title>
</svelte:head>

<header class="grid gap-1">
	<h1 class="text-heading">{m.staff_heading()}</h1>
	<p class="text-body text-muted-foreground">{m.staff_description()}</p>
</header>

{#if notes.length}
	<Item.Group class="gap-2">
		{#each notes as note (note.id)}
			<Item.Root variant="outline" size="sm" role="listitem">
				<Item.Content>
					<Item.Title>{note.text}</Item.Title>
					<Item.Description>{note.owner}</Item.Description>
				</Item.Content>
			</Item.Root>
		{/each}
	</Item.Group>
{:else}
	<Empty.Root>
		<Empty.Header>
			<Empty.Media variant="icon"><StickyNoteIcon /></Empty.Media>
			<Empty.Title>{m.staff_empty_title()}</Empty.Title>
			<Empty.Description>{m.staff_empty_description()}</Empty.Description>
		</Empty.Header>
	</Empty.Root>
{/if}

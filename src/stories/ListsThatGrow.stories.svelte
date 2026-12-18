<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import { page } from '$app/state';
	import SearchIcon from '@lucide/svelte/icons/search';
	import StickyNoteIcon from '@lucide/svelte/icons/sticky-note';
	import FormField from '#lib/components/forms/form-field.svelte';
	import PageLinks from '#lib/components/page/page-links.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Item from '#lib/components/ui/item/index.js';

	/**
	 * How a list is shown once there is more of it than fits: pages, a search, and what each says
	 * when there is nothing to show. The guide on this page says which to use.
	 */
	const { Story } = defineMeta({
		title: 'Patterns/Lists that grow',
		beforeEach: () => {
			Object.assign(page, { url: new URL('https://example.com/notes') });
		}
	});

	const notes = ['Find the moth in relay 70', 'Book the room for Thursday', 'Order more tape'];
</script>

{#snippet list(shown: string[])}
	<Item.Group class="gap-2">
		{#each shown as note (note)}
			<Item.Root variant="outline" size="sm" role="listitem">
				<Item.Content><Item.Title>{note}</Item.Title></Item.Content>
			</Item.Root>
		{/each}
	</Item.Group>
{/snippet}

{#snippet search(value: string)}
	<form role="search" class="flex items-end gap-2" onsubmit={(event) => event.preventDefault()}>
		<FormField label="Search by name or email" class="flex-1">
			{#snippet control(attributes)}
				<Input {...attributes} type="search" name="q" {value} autocomplete="off" />
			{/snippet}
		</FormField>
		<Button type="submit" variant="outline"><SearchIcon aria-hidden="true" />Search</Button>
	</form>
{/snippet}

<!-- The newest fifty, and a way to the ones before. Nothing loads by itself as they scroll. -->
<Story
	name="Pages"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole('link', { name: m.list_older() })).toBeVisible();
		await expect(canvas.queryByRole('link', { name: m.list_newer() })).toBeNull();
	}}
>
	{#snippet template()}
		<div class="grid max-w-md gap-stack">
			{@render list(notes)}
			<PageLinks label="Pages of notes" newer={null} older="a-place" />
		</div>
	{/snippet}
</Story>

<!-- People look for one of these by name, so a search does more than pages would. When there are
	more than it shows, it says so. -->
<Story name="A search, cut off">
	{#snippet template()}
		<div class="grid max-w-md gap-stack">
			{@render search('')}
			{@render list(['Ada Lovelace', 'Alan Turing', 'Grace Hopper'])}
			<p class="text-caption text-muted-foreground" role="status">
				Showing the first 3. Search to find someone else.
			</p>
		</div>
	{/snippet}
</Story>

<!-- Nothing matches: it repeats what they searched for, says what to try, and offers to start
	again. The search stays there to change. -->
<Story name="Nothing found">
	{#snippet template()}
		<div class="grid max-w-md gap-stack">
			{@render search('moth')}
			<Empty.Root>
				<Empty.Header>
					<Empty.Media variant="icon"><SearchIcon /></Empty.Media>
					<Empty.Title>No one found</Empty.Title>
					<Empty.Description>
						Nobody's name or email address contains “moth”. Check the spelling, or search for part
						of a name or address.
					</Empty.Description>
				</Empty.Header>
				<Empty.Content>
					<Button variant="outline" href="#users">Clear search</Button>
				</Empty.Content>
			</Empty.Root>
		</div>
	{/snippet}
</Story>

<!-- Nothing has been added: it says what will appear here. The way to add the first is in reach:
	on the notes page, the form above it. -->
<Story name="Nothing yet">
	{#snippet template()}
		<div class="max-w-md">
			<Empty.Root>
				<Empty.Header>
					<Empty.Media variant="icon"><StickyNoteIcon /></Empty.Media>
					<Empty.Title>No notes yet</Empty.Title>
					<Empty.Description>
						Notes you add here are shared with everyone in the workspace.
					</Empty.Description>
				</Empty.Header>
			</Empty.Root>
		</div>
	{/snippet}
</Story>

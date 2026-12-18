<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import StickyNoteIcon from '@lucide/svelte/icons/sticky-note';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Item from '#lib/components/ui/item/index.js';

	const { Story } = defineMeta({
		title: 'UI/Item',
		component: Item.Root,
		tags: ['autodocs']
	});

	const variants = ['default', 'outline', 'muted'] as const;
	const sizes = ['default', 'sm', 'xs'] as const;
</script>

<!-- Put items in a group and give each `role="listitem"`, so a screen reader says how many there
	are. -->
<Story
	name="List"
	play={async ({ canvasElement }) => {
		const list = within(canvasElement).getByRole('list');
		await expect(within(list).getAllByRole('listitem')).toHaveLength(2);
	}}
>
	{#snippet template()}
		<!-- In a group, each item takes the listitem role. -->
		<Item.Group class="max-w-md gap-2">
			<Item.Root variant="outline" size="sm" role="listitem">
				<Item.Media variant="icon"><StickyNoteIcon /></Item.Media>
				<Item.Content>
					<Item.Title>Find the moth in relay 70</Item.Title>
					<Item.Description>Grace Hopper</Item.Description>
				</Item.Content>
				<Item.Actions><Button size="sm" variant="outline">Delete</Button></Item.Actions>
			</Item.Root>
			<Item.Root variant="outline" size="sm" role="listitem">
				<Item.Content>
					<Item.Title>Book the room for Thursday</Item.Title>
					<Item.Description>Ada Lovelace</Item.Description>
				</Item.Content>
			</Item.Root>
		</Item.Group>
	{/snippet}
</Story>

<Story name="Variants and sizes">
	{#snippet template()}
		<div class="grid max-w-md gap-2">
			{#each variants as variant (variant)}
				{#each sizes as size (size)}
					<Item.Root {variant} {size}>
						<Item.Content>
							<Item.Title>{variant}, {size}</Item.Title>
							<Item.Description>An item's description.</Item.Description>
						</Item.Content>
					</Item.Root>
				{/each}
			{/each}
		</div>
	{/snippet}
</Story>

<!-- Text is never cut short: someone who cannot read the rest of a note, or the warning under a
	setting, has no way to find it. Where a skeleton must match, clamp the text there
	(`line-clamp-2`), with the whole of it a step away. -->
<Story
	name="Long text"
	play={async ({ canvasElement }) => {
		for (const part of canvasElement.querySelectorAll<HTMLElement>(
			'[data-slot="item-title"], [data-slot="item-description"]'
		)) {
			await expect(part.scrollHeight).toBeLessThanOrEqual(part.clientHeight);
			await expect(part.scrollWidth).toBeLessThanOrEqual(part.clientWidth);
		}
	}}
>
	{#snippet template()}
		<Item.Group class="w-72">
			<Item.Root variant="outline" role="listitem">
				<Item.Content>
					<Item.Title>
						Bring the projector, the long cable and the spare batteries to the meeting on Thursday
					</Item.Title>
					<Item.Description>
						Your account, your notes and your place in every workspace are deleted. This cannot be
						undone. https://example.com/a-very-long-address-without-anywhere-to-break-it
					</Item.Description>
				</Item.Content>
			</Item.Root>
		</Item.Group>
	{/snippet}
</Story>

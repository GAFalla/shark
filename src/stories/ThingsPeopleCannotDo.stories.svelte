<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Item from '#lib/components/ui/item/index.js';

	/**
	 * What to show when someone may not do something: nothing, if their role never allows it, or
	 * the control switched off with the reason, if something else has to change first. The guide
	 * on this page says which.
	 */
	const { Story } = defineMeta({ title: 'Patterns/Things people cannot do' });

	const notes = [
		{ text: 'Find the moth in relay 70', author: 'You', mine: true },
		{ text: 'Book the room for Thursday', author: 'Grace Hopper', mine: false },
		{ text: 'Order more tape', author: 'You', mine: true }
	];
</script>

<!-- A member may delete their own notes only: the others have no "Delete" at all, since nothing
	they could do would let them. -->
<Story
	name="Not for their role"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getAllByRole('button', { name: /^Delete note/ })).toHaveLength(2);
		await expect(
			canvas.queryByRole('button', { name: 'Delete note: Book the room for Thursday' })
		).toBeNull();
	}}
>
	{#snippet template()}
		<Item.Group class="max-w-md gap-2">
			{#each notes as note (note.text)}
				<Item.Root variant="outline" size="sm" role="listitem">
					<Item.Content>
						<Item.Title>{note.text}</Item.Title>
						<Item.Description>{note.author}</Item.Description>
					</Item.Content>
					{#if note.mine}
						<Item.Actions>
							<Button variant="outline" size="sm" aria-label="Delete note: {note.text}">
								Delete
							</Button>
						</Item.Actions>
					{/if}
				</Item.Root>
			{/each}
		</Item.Group>
	{/snippet}
</Story>

<!-- They could delete their account once someone else owns their workspace: the button is there,
	switched off, and the reason beside it says what to do. A screen reader reads the reason with
	the button. -->
<Story
	name="Not yet"
	play={async ({ canvasElement }) => {
		const button = within(canvasElement).getByRole('button', { name: 'Delete account' });
		await expect(button).toBeDisabled();
		await expect(button).toHaveAccessibleDescription(/Make someone else an owner/);
	}}
>
	{#snippet template()}
		<Item.Group class="max-w-md">
			<Item.Root variant="outline" role="listitem">
				<Item.Content>
					<Item.Title>Delete your account</Item.Title>
					<Item.Description>Your notes and your own workspace go with it.</Item.Description>
					<Item.Description id="cannot-delete-reason">
						Make someone else an owner of Analytical Engines first: it has other people in it.
					</Item.Description>
				</Item.Content>
				<Item.Actions>
					<Button variant="destructive" size="sm" disabled aria-describedby="cannot-delete-reason">
						Delete account
					</Button>
				</Item.Actions>
			</Item.Root>
		</Item.Group>
	{/snippet}
</Story>

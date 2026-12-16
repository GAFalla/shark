<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import DeletingNotes from './deleting/DeletingNotes.svelte';

	/**
	 * What happens when someone deletes, removes or cancels something: either it is done at once and
	 * can be undone, or it asks first. The guide on this page says which.
	 */
	const { Story } = defineMeta({
		title: 'Patterns/Deleting and undoing',
		// Each example has a frame of its own: they all show toasts and dialogs.
		parameters: { docs: { story: { inline: false, height: '320px' } } }
	});
</script>

<!-- Their own note: it goes at once, and "Undo" in the toast puts it back where it was. -->
<Story
	name="Done at once, with Undo"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole('button', { name: 'Delete note: Find the moth in relay 70' })
		);
		await expect(canvas.getAllByRole('listitem')[0]).toHaveTextContent('Book the room');
		// Nothing asked.
		await expect(screen.queryByRole('alertdialog')).toBeNull();
		const undo = await screen.findByRole('button', { name: 'Undo' });
		await waitFor(() => expect(undo).toBeVisible());
		await userEvent.click(undo);
		await waitFor(() => expect(canvas.getAllByText('Find the moth in relay 70')[0]).toBeVisible());
		await waitFor(() => expect(screen.getByText('Note put back')).toBeVisible());
	}}
>
	{#snippet template()}<DeletingNotes />{/snippet}
</Story>

<!-- Someone else's note: it affects another person, so it asks, saying what will happen. "Cancel"
	has focus, so pressing Enter by habit changes nothing. -->
<Story
	name="Asks first"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const remove = canvas.getByRole('button', { name: 'Delete note: Book the room for Thursday' });
		await userEvent.click(remove);
		const dialog = await screen.findByRole('alertdialog', {
			name: 'Delete the note by Grace Hopper?'
		});
		await waitFor(() =>
			expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus()
		);
		await userEvent.keyboard('{Enter}');
		await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
		await expect(canvas.getAllByText('Book the room for Thursday')[0]).toBeVisible();

		await userEvent.click(remove);
		const again = await screen.findByRole('alertdialog');
		await waitFor(() =>
			expect(within(again).getByRole('button', { name: 'Delete' })).toBeVisible()
		);
		await userEvent.click(within(again).getByRole('button', { name: 'Delete' }));
		await waitFor(() => expect(screen.getByText('Note deleted')).toBeVisible());
		// It cannot be undone, as the question said.
		await expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
	}}
>
	{#snippet template()}<DeletingNotes />{/snippet}
</Story>

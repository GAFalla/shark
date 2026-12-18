<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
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

<!-- Their own note: it goes at once, and "Undo" in the toast puts it back where it was. Focus
	moves to the next note's "Delete", and back to the note once it is put back. -->
<Story
	name="Done at once, with Undo"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		canvas.getByRole('button', { name: 'Delete note: Find the moth in relay 70' }).focus();
		await userEvent.keyboard('{Enter}');
		await expect(canvas.getAllByRole('listitem')[0]).toHaveTextContent('Book the room');
		await waitFor(() =>
			expect(
				canvas.getByRole('button', { name: 'Delete note: Book the room for Thursday' })
			).toHaveFocus()
		);
		// Nothing asked.
		await expect(screen.queryByRole('alertdialog')).toBeNull();
		const undo = await screen.findByRole('button', { name: m.undo() });
		await waitFor(() => expect(undo).toBeVisible());
		await userEvent.click(undo);
		await waitFor(() => expect(canvas.getAllByText('Find the moth in relay 70')[0]).toBeVisible());
		await waitFor(() => expect(screen.getByText('Note put back')).toBeVisible());
		await waitFor(() =>
			expect(
				canvas.getByRole('button', { name: 'Delete note: Find the moth in relay 70' })
			).toHaveFocus()
		);
	}}
>
	{#snippet template()}<DeletingNotes />{/snippet}
</Story>

<!-- Someone else's note: it affects another person, so it asks, saying what will happen. "Cancel"
	has focus, so pressing Enter by habit changes nothing. Once it is deleted, focus goes to where the
	note was. -->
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
			expect(within(dialog).getByRole('button', { name: m.confirm_go_back() })).toHaveFocus()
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
		await expect(screen.queryByRole('button', { name: m.undo() })).toBeNull();
		// Focus is where the note was, not lost to the start of the page.
		await waitFor(() =>
			expect(canvas.getByRole('button', { name: 'Delete note: Order more tape' })).toHaveFocus()
		);
	}}
>
	{#snippet template()}<DeletingNotes />{/snippet}
</Story>

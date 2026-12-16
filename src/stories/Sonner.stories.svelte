<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import { toastUndo } from '#lib/toast-undo.ts';

	const { Story } = defineMeta({
		title: 'UI/Toast',
		component: Toaster,
		tags: ['autodocs']
	});
</script>

<Story
	name="Success and error"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		// Toasts slide in, so wait for each to finish appearing.
		await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
		await waitFor(() => expect(screen.getByText('Changes saved')).toBeVisible());
		await userEvent.click(canvas.getByRole('button', { name: 'Fail' }));
		await waitFor(() => expect(screen.getByText('Could not save. Try again.')).toBeVisible());
	}}
>
	{#snippet template()}
		<div class="flex gap-2">
			<Button onclick={() => toast.success('Changes saved')}>Save</Button>
			<Button variant="outline" onclick={() => toast.error('Could not save. Try again.')}>
				Fail
			</Button>
		</div>
		<Toaster />
	{/snippet}
</Story>

<!-- What `toastFailure` (src/lib/toast-failure.ts) shows for an error nobody expected: the
	reference the server logged it under, in a toast that stays until it is closed. -->
<Story
	name="Error with a reference"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole('button', { name: 'Fail' }));
		await waitFor(() => expect(screen.getByText(/K7Q2-M9XD/)).toBeVisible());
		await userEvent.click(screen.getByRole('button', { name: 'Close' }));
		await waitFor(() => expect(screen.queryByText(/K7Q2-M9XD/)).toBeNull());
	}}
>
	{#snippet template()}
		<Button
			variant="outline"
			onclick={() =>
				toast.error('Could not save. Try again.', {
					description: 'If it keeps happening and you get in touch, quote the reference K7Q2-M9XD.',
					duration: Number.POSITIVE_INFINITY,
					closeButton: true
				})}
		>
			Fail
		</Button>
		<Toaster />
	{/snippet}
</Story>

<!-- What `toastUndo` (src/lib/toast-undo.ts) shows for something done at once that can be put
	back. It stays for ten seconds, longer while the pointer is over it. -->
<Story
	name="With Undo"
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: 'Delete' }));
		const undo = await screen.findByRole('button', { name: 'Undo' });
		await waitFor(() => expect(undo).toBeVisible());
		await userEvent.click(undo);
		await waitFor(() => expect(screen.getByText('Note put back')).toBeVisible());
	}}
>
	{#snippet template()}
		<Button
			variant="outline"
			onclick={() =>
				toastUndo('Note deleted', {
					undo: () => Promise.resolve(),
					undone: 'Note put back',
					failed: 'Could not put the note back. Try again.'
				})}
		>
			Delete
		</Button>
		<Toaster />
	{/snippet}
</Story>

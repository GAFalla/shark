<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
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
	reference the server logged it under. Like every failure, it stays until it is closed. -->
<Story
	name="Error with a reference"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole('button', { name: 'Fail' }));
		await waitFor(() => expect(screen.getByText(/K7Q2-M9XD/)).toBeVisible());
		await userEvent.click(screen.getByRole('button', { name: m.toast_close() }));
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
	back. It stays until it is closed, and the answer to "Undo" takes its place. -->
<Story
	name="With Undo"
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: 'Delete' }));
		const undo = await screen.findByRole('button', { name: m.undo() });
		await waitFor(() => expect(undo).toBeVisible());
		await userEvent.click(undo);
		await waitFor(() => expect(screen.getByText('Note put back')).toBeVisible());
		// In the same place: the answer replaced the toast rather than adding one.
		await expect(screen.queryByText('Note deleted')).toBeNull();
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

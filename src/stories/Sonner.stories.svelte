<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Toaster } from '#lib/components/ui/sonner/index.js';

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
		await userEvent.click(screen.getByRole('button', { name: 'Close toast' }));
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

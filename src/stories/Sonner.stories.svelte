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

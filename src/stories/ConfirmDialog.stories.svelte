<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import ConfirmDialog from '#lib/components/forms/confirm-dialog.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import { fakeForm } from './fake-form.ts';

	let open = $state(false);

	const { Story } = defineMeta({
		title: 'Forms/Confirm dialog',
		component: ConfirmDialog,
		tags: ['autodocs'],
		// Each story has a frame of its own on the docs page: the dialog covers its page.
		parameters: { docs: { story: { inline: false, height: '320px' } } },
		// The stories share the dialog, and one ends with it open.
		beforeEach: () => {
			open = false;
		}
	});

	let answer = Promise.withResolvers<boolean>();
	const form = fakeForm(() => answer.promise);

	async function ask(canvasElement: HTMLElement) {
		answer = Promise.withResolvers<boolean>();
		await userEvent.click(within(canvasElement).getByRole('button', { name: 'Leave workspace' }));
		const dialog = await screen.findByRole('alertdialog', { name: 'Leave Acme?' });
		const leave = within(dialog).getByRole('button', { name: 'Leave' });
		await waitFor(() => expect(leave).toBeVisible());
		return leave;
	}
</script>

{#snippet leaving()}
	<Button variant="outline" onclick={() => (open = true)}>Leave workspace</Button>
	<ConfirmDialog
		bind:open
		{form}
		title="Leave Acme?"
		description="You will lose access to it. Someone who runs it can invite you again."
		confirm="Leave"
		succeeded="You left Acme"
		failed="Could not leave the workspace. Try again."
	/>
	<Toaster />
{/snippet}

<!-- What opens it: a button that names the action. The other stories open the dialog. -->
<Story name="Closed">
	{#snippet template()}{@render leaving()}{/snippet}
</Story>

<Story
	name="Asking"
	tags={['!autodocs']}
	play={async ({ canvasElement }) => {
		await ask(canvasElement);
		await waitFor(() =>
			expect(screen.getByRole('button', { name: m.confirm_go_back() })).toHaveFocus()
		);
	}}
>
	{#snippet template()}{@render leaving()}{/snippet}
</Story>

<!-- When the result is not known before the server answers, the dialog waits for it. -->
<Story
	name="Waiting for the server"
	tags={['!autodocs']}
	play={async ({ canvasElement }) => {
		const leave = await ask(canvasElement);
		await userEvent.click(leave);
		await expect(leave).toBeDisabled();
		await expect(screen.getByRole('alertdialog')).toBeVisible();
		answer.resolve(true);
		await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
		await waitFor(() => expect(screen.getByText('You left Acme')).toBeVisible());
	}}
>
	{#snippet template()}{@render leaving()}{/snippet}
</Story>

<!-- It stays open, so they can try again. -->
<Story
	name="Failed"
	tags={['!autodocs']}
	play={async ({ canvasElement }) => {
		const leave = await ask(canvasElement);
		await userEvent.click(leave);
		answer.reject(new Error('Server down'));
		await waitFor(() =>
			expect(screen.getByText('Could not leave the workspace. Try again.')).toBeVisible()
		);
		await expect(leave).toBeEnabled();
		await userEvent.click(screen.getByRole('button', { name: m.confirm_go_back() }));
		await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
	}}
>
	{#snippet template()}{@render leaving()}{/snippet}
</Story>

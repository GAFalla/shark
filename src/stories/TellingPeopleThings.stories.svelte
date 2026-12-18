<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import { toast } from 'svelte-sonner';
	import InfoIcon from '@lucide/svelte/icons/info';
	import FormField from '#lib/components/forms/form-field.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import { toastFailure } from '#lib/toast-failure.ts';

	/**
	 * Where to say something: a toast for the result of what they just did, a message beside the
	 * field it is about, or an Alert for something true of the page. The guide on this page says
	 * which.
	 */
	const { Story } = defineMeta({
		title: 'Patterns/Telling people things',
		// Each example has a frame of its own: the toasts cover the page.
		parameters: { docs: { story: { inline: false, height: '240px' } } }
	});
</script>

<!-- What they just did worked: a toast says so, and goes by itself. -->
<Story
	name="It worked"
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: 'Add note' }));
		await waitFor(() => expect(screen.getByText('Note added')).toBeVisible());
	}}
>
	{#snippet template()}
		<Button onclick={() => toast.success('Note added')}>Add note</Button>
		<Toaster />
	{/snippet}
</Story>

<!-- What they just did failed: the toast says what did not happen and what to do, and stays
	until it is closed, so it cannot be missed. -->
<Story
	name="It failed"
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: 'Add note' }));
		await waitFor(() =>
			expect(screen.getByText('Could not add the note. Try again.')).toBeVisible()
		);
		await expect(screen.getByRole('button', { name: m.toast_close() })).toBeVisible();
	}}
>
	{#snippet template()}
		<Button onclick={() => toastFailure('Could not add the note. Try again.', new Error())}>
			Add note
		</Button>
		<Toaster />
	{/snippet}
</Story>

<!-- Something is wrong with one field: it says so beside it, and how to put it right. A screen
	reader reads it with the field. -->
<Story
	name="One field is wrong"
	play={async ({ canvasElement }) => {
		const field = within(canvasElement).getByRole('textbox', { name: 'Email address' });
		await expect(field).toHaveAccessibleDescription(
			'Enter an email address in the form name@example.com.'
		);
	}}
>
	{#snippet template()}
		<div class="max-w-sm">
			<FormField
				label="Email address"
				issues={[{ message: 'Enter an email address in the form name@example.com.' }]}
			>
				{#snippet control(attributes)}
					<Input {...attributes} type="email" value="ada@" />
				{/snippet}
			</FormField>
		</div>
	{/snippet}
</Story>

<!-- The form as a whole was refused, as a wrong password is: the message is at the top of the
	form, and is read out as soon as it appears. -->
<Story
	name="The form was refused"
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByRole('alert')).toHaveTextContent(
			'Check your email address and password. If you have forgotten the password, set a new one.'
		);
	}}
>
	{#snippet template()}
		<div class="grid max-w-sm gap-stack">
			<p class="text-body text-destructive" role="alert">
				Check your email address and password. If you have forgotten the password, set a new one.
			</p>
			<FormField label="Email address">
				{#snippet control(attributes)}
					<Input {...attributes} type="email" value="ada@example.com" />
				{/snippet}
			</FormField>
		</div>
	{/snippet}
</Story>

<!-- Something is true of the page, such as a link that has expired: an Alert at the top says so,
	for as long as it is true. -->
<Story
	name="About the page"
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByRole('status')).toHaveTextContent(/link has expired/);
	}}
>
	{#snippet template()}
		<Alert.Root role="status" class="max-w-md">
			<InfoIcon />
			<Alert.Description>
				That link has expired or has already been used. Ask for a new one below.
			</Alert.Description>
		</Alert.Root>
	{/snippet}
</Story>

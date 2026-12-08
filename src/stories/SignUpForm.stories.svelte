<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, waitFor, within } from 'storybook/test';
	import SignUpForm from '#lib/components/auth/sign-up-form.svelte';

	const { Story } = defineMeta({
		title: 'Auth/Sign-up form',
		component: SignUpForm
	});
</script>

<Story name="Default" />

<Story
	name="Field errors"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByLabelText('Password'), 'short');
		await userEvent.click(canvas.getByRole('button', { name: 'Create account' }));
		await expect(await canvas.findByText('Enter your name.')).toBeVisible();
		await expect(await canvas.findByText('Use at least 8 characters.')).toBeVisible();

		// A failed submission takes them to the first mistake, which describes itself.
		const name = canvas.getByLabelText('Name');
		await waitFor(() => expect(name).toHaveFocus());
		await expect(name).toHaveAccessibleDescription('Enter your name.');
	}}
/>

<Story
	name="Errors go when fixed"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole('button', { name: 'Create account' }));
		await expect(await canvas.findByText('Enter your name.')).toBeVisible();

		// No need to submit again: the error goes as soon as the name is there.
		await userEvent.type(canvas.getByLabelText('Name'), 'Ada');
		await waitFor(() => expect(canvas.queryByText('Enter your name.')).toBeNull());
	}}
/>

<Story
	name="Checked on leaving a field"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		// The stories share one form; a reset makes it new, as on a page just opened.
		canvasElement.querySelector('form')?.reset();
		const email = canvas.getByLabelText('Email');

		// Nothing while they are still typing it…
		await userEvent.type(email, 'ada@');
		await expect(canvas.queryByText('Enter a valid email address.')).toBeNull();

		// …but once they move on, the mistake shows, linked to its field.
		await userEvent.tab();
		await expect(await canvas.findByText('Enter a valid email address.')).toBeVisible();
		await expect(email).toHaveAccessibleDescription('Enter a valid email address.');
	}}
/>

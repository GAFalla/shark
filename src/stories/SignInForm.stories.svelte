<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, within } from 'storybook/test';
	import SignInForm from '#lib/components/auth/sign-in-form.svelte';

	const { Story } = defineMeta({
		title: 'Auth/Sign-in form',
		component: SignInForm
	});
</script>

<Story name="Default" />

<Story
	name="Field errors"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByLabelText('Email'), 'not-an-email');
		await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
		await expect(await canvas.findByText('Enter a valid email address.')).toBeVisible();
		await expect(await canvas.findByText('Enter your password.')).toBeVisible();
	}}
/>

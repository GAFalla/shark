<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, within } from 'storybook/test';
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
	}}
/>

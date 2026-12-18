<script module lang="ts">
	import type { ComponentProps } from 'svelte';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, userEvent, within } from 'storybook/test';
	import SignInForm from '#lib/components/auth/sign-in-form.svelte';
	import PublicPage from '#lib/components/page/public-page.svelte';

	const { Story } = defineMeta({
		title: 'Auth/Sign-in form',
		component: SignInForm,
		tags: ['autodocs'],
		// On its page, as it is in the app: the page draws the card.
		render: template,
		// Each story has a frame of its own on the docs page: its stories share one form. The ones
		// that type into it stay off that page, which would jump as the focus moves.
		parameters: { docs: { story: { inline: false, height: '520px' } } }
	});
</script>

{#snippet template(args: ComponentProps<typeof SignInForm>)}
	<PublicPage title="Sign in" description="Enter your email and password to continue.">
		<SignInForm {...args} />
	</PublicPage>
{/snippet}

<Story name="Default" />

<Story
	name="Field errors"
	tags={['!autodocs']}
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByLabelText('Email'), 'not-an-email');
		await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
		await expect(
			await canvas.findByText('Enter an email address in the form name@example.com.')
		).toBeVisible();
		await expect(await canvas.findByText('Enter your password.')).toBeVisible();
	}}
/>

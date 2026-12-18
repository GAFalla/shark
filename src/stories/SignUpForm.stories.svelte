<script module lang="ts">
	import type { ComponentProps } from 'svelte';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, spyOn, userEvent, waitFor, within } from 'storybook/test';
	import SignUpForm from '#lib/components/auth/sign-up-form.svelte';
	import PublicPage from '#lib/components/page/public-page.svelte';

	const { Story } = defineMeta({
		title: 'Auth/Sign-up form',
		component: SignUpForm,
		tags: ['autodocs'],
		// On its page, as it is in the app: the page draws the card.
		render: template,
		// Each story has a frame of its own on the docs page: its stories share one form. The ones
		// that type into it stay off that page, which would jump as the focus moves.
		parameters: { docs: { story: { inline: false, height: '640px' } } }
	});
</script>

{#snippet template(args: ComponentProps<typeof SignUpForm>)}
	<PublicPage title="Create an account" description="Enter your details to get started.">
		<SignUpForm {...args} />
	</PublicPage>
{/snippet}

<Story name="Default" />

<Story
	name="Field errors"
	tags={['!autodocs']}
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

<!-- A refused form shows the first mistake by scrolling to it. Moving focus there, as on a
	computer, would bring up the keyboard over the message. -->
<Story
	name="Field errors on a phone"
	tags={['!autodocs']}
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		canvasElement.querySelector('form')?.reset();

		// A screen that is touched, not pointed at with a mouse. Only `matches` is read.
		const realMatchMedia = window.matchMedia.bind(window);
		const touch = spyOn(window, 'matchMedia').mockImplementation((query) =>
			query === '(pointer: coarse)'
				? ({ media: query, matches: true } as MediaQueryList)
				: realMatchMedia(query)
		);
		const scrolled = spyOn(Element.prototype, 'scrollIntoView');
		try {
			const button = canvas.getByRole('button', { name: 'Create account' });
			await userEvent.click(button);
			await expect(await canvas.findByText('Enter your name.')).toBeVisible();

			// The first mistake is brought into view, whole, without bringing up the keyboard over it.
			await waitFor(() => expect(scrolled).toHaveBeenCalled());
			await expect(scrolled.mock.contexts[0]).toHaveAttribute('data-slot', 'field');
			await expect(scrolled.mock.contexts[0]).toHaveTextContent('Enter your name.');
			await expect(canvas.getByLabelText('Name')).not.toHaveFocus();
		} finally {
			touch.mockRestore();
			scrolled.mockRestore();
		}
	}}
/>

<Story
	name="Errors go when fixed"
	tags={['!autodocs']}
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole('button', { name: 'Create account' }));
		await expect(await canvas.findByText('Enter your name.')).toBeVisible();

		// No need to submit again: the error goes as soon as the name is there.
		await userEvent.type(canvas.getByLabelText('Name'), 'Ada');
		await waitFor(() => expect(canvas.queryByText('Enter your name.')).toBeNull());
	}}
/>

<!-- Checking sooner would call an address wrong while it is still being typed. -->
<Story
	name="Checked on leaving a field"
	tags={['!autodocs']}
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		// The stories share one form; a reset makes it new, as on a page just opened.
		canvasElement.querySelector('form')?.reset();
		const email = canvas.getByLabelText('Email');

		// Nothing while they are still typing it…
		await userEvent.type(email, 'ada@');
		await expect(
			canvas.queryByText('Enter an email address in the form name@example.com.')
		).toBeNull();

		// …but once they move on, the mistake shows, linked to its field.
		await userEvent.tab();
		await expect(
			await canvas.findByText('Enter an email address in the form name@example.com.')
		).toBeVisible();
		await expect(email).toHaveAccessibleDescription(
			'Enter an email address in the form name@example.com.'
		);
	}}
/>

<!-- An empty field is unfinished, not wrong, so passing through it says nothing. -->
<Story
	name="Nothing said about an empty field until it is sent"
	tags={['!autodocs']}
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		canvasElement.querySelector('form')?.reset();
		const email = canvas.getByLabelText('Email');

		// A mistake shows once they move on…
		await userEvent.type(email, 'ada@');
		await userEvent.tab();
		await expect(
			await canvas.findByText('Enter an email address in the form name@example.com.')
		).toBeVisible();

		// …and goes when they clear the field to start again, with nothing in its place.
		await userEvent.clear(email);
		await userEvent.tab();
		await waitFor(() =>
			expect(canvas.queryByText('Enter an email address in the form name@example.com.')).toBeNull()
		);
		await expect(canvas.queryByText('Enter your email address.')).toBeNull();
		await expect(email).not.toHaveAttribute('aria-invalid');

		// Sending it empty is the mistake, and it says so.
		await userEvent.click(canvas.getByRole('button', { name: 'Create account' }));
		await expect(await canvas.findByText('Enter your email address.')).toBeVisible();

		// From then on it says so as soon as the field is empty again.
		await userEvent.type(email, 'ada@example.com');
		await waitFor(() => expect(canvas.queryByText('Enter your email address.')).toBeNull());
		await userEvent.clear(email);
		await expect(await canvas.findByText('Enter your email address.')).toBeVisible();
	}}
/>

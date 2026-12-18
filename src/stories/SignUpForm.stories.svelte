<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { PASSWORD_MIN_LENGTH } from '#lib/auth.schema.ts';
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
		await userEvent.type(canvas.getByLabelText(m.field_password()), 'short');
		await userEvent.click(canvas.getByRole('button', { name: m.sign_up_submit() }));
		await expect(await canvas.findByText(m.name_required())).toBeVisible();
		await expect(
			await canvas.findByText(m.password_too_short({ min: PASSWORD_MIN_LENGTH }))
		).toBeVisible();

		// A failed submission takes them to the first mistake, which describes itself.
		const name = canvas.getByLabelText(m.field_name());
		await waitFor(() => expect(name).toHaveFocus());
		await expect(name).toHaveAccessibleDescription(m.name_required());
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
			const button = canvas.getByRole('button', { name: m.sign_up_submit() });
			await userEvent.click(button);
			await expect(await canvas.findByText(m.name_required())).toBeVisible();

			// The first mistake is brought into view, whole, without bringing up the keyboard over it.
			await waitFor(() => expect(scrolled).toHaveBeenCalled());
			await expect(scrolled.mock.contexts[0]).toHaveAttribute('data-slot', 'field');
			await expect(scrolled.mock.contexts[0]).toHaveTextContent(m.name_required());
			await expect(canvas.getByLabelText(m.field_name())).not.toHaveFocus();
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
		await userEvent.click(canvas.getByRole('button', { name: m.sign_up_submit() }));
		await expect(await canvas.findByText(m.name_required())).toBeVisible();

		// No need to submit again: the error goes as soon as the name is there.
		await userEvent.type(canvas.getByLabelText(m.field_name()), 'Ada');
		await waitFor(() => expect(canvas.queryByText(m.name_required())).toBeNull());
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
		const email = canvas.getByLabelText(m.field_email());

		// Nothing while they are still typing it…
		await userEvent.type(email, 'ada@');
		await expect(canvas.queryByText(m.email_invalid())).toBeNull();

		// …but once they move on, the mistake shows, linked to its field.
		await userEvent.tab();
		await expect(await canvas.findByText(m.email_invalid())).toBeVisible();
		await expect(email).toHaveAccessibleDescription(m.email_invalid());
	}}
/>

<!-- An empty field is unfinished, not wrong, so passing through it says nothing. -->
<Story
	name="Nothing said about an empty field until it is sent"
	tags={['!autodocs']}
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		canvasElement.querySelector('form')?.reset();
		const email = canvas.getByLabelText(m.field_email());

		// A mistake shows once they move on…
		await userEvent.type(email, 'ada@');
		await userEvent.tab();
		await expect(await canvas.findByText(m.email_invalid())).toBeVisible();

		// …and goes when they clear the field to start again, with nothing in its place.
		await userEvent.clear(email);
		await userEvent.tab();
		await waitFor(() => expect(canvas.queryByText(m.email_invalid())).toBeNull());
		await expect(canvas.queryByText(m.email_required())).toBeNull();
		await expect(email).not.toHaveAttribute('aria-invalid');

		// Sending it empty is the mistake, and it says so.
		await userEvent.click(canvas.getByRole('button', { name: m.sign_up_submit() }));
		await expect(await canvas.findByText(m.email_required())).toBeVisible();

		// From then on it says so as soon as the field is empty again.
		await userEvent.type(email, 'ada@example.com');
		await waitFor(() => expect(canvas.queryByText(m.email_required())).toBeNull());
		await userEvent.clear(email);
		await expect(await canvas.findByText(m.email_required())).toBeVisible();
	}}
/>

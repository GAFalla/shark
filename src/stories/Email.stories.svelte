<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import EmailLayout from '#lib/server/emails/EmailLayout.svelte';
	import { emails } from '#lib/server/emails/templates.ts';

	const { Story } = defineMeta({
		title: 'Emails/Layout',
		component: EmailLayout,
		tags: ['autodocs'],
		parameters: { layout: 'fullscreen' }
	});

	const url = 'https://app.example.com/link?token=abc123';
</script>

<Story
	name="Invitation"
	args={{
		content: emails.invitation(
			{
				inviter: 'Ada Lovelace',
				workspace: 'Acme',
				role: 'Member',
				email: 'sam@example.com',
				days: 7
			},
			url,
			'en'
		),
		locale: 'en'
	}}
	play={async ({ canvasElement }) => {
		const email = within(canvasElement);
		await expect(email.getByRole('link', { name: m.email_invitation_action() })).toHaveAttribute(
			'href',
			url
		);
		// The address is also written out, for mail apps where the button does not work.
		await expect(email.getByRole('link', { name: url })).toBeVisible();
	}}
/>

<Story
	name="Confirm email address"
	args={{ content: emails.verifyEmail({ name: 'Ada' }, url, 'en'), locale: 'en' }}
/>

<Story
	name="Reset password"
	args={{ content: emails.resetPassword({ name: 'Ada' }, url, 'en'), locale: 'en' }}
/>

<!-- Sent instead of a confirmation when someone signs up with an address that has an account,
	so the sign-up form can answer the same way whether or not it does. -->
<Story
	name="Already has an account"
	args={{ content: emails.existingAccount({ name: 'Ada' }, url, 'en'), locale: 'en' }}
/>

<!-- Changing the address, step one: the current address approves the change. -->
<Story
	name="Approve an email change"
	args={{
		content: emails.approveEmailChange({ name: 'Ada' }, 'ada@new.example.com', url, 'en'),
		locale: 'en'
	}}
/>

<!-- Changing the address, step two: the new address confirms it is theirs. -->
<Story
	name="Confirm a new email address"
	args={{ content: emails.confirmNewEmail({ name: 'Ada' }, url, 'en'), locale: 'en' }}
/>

<Story
	name="Password changed"
	args={{
		content: emails.passwordChanged({ name: 'Ada' }, '7 December 2026 at 09:30 UTC', url, 'en'),
		locale: 'en'
	}}
/>

<Story
	name="Invitation not delivered"
	args={{
		content: emails.invitationUndeliverable(
			{ name: 'Ada' },
			{ email: 'nobody@example.com', workspace: 'Acme' },
			url,
			'en'
		),
		locale: 'en'
	}}
/>

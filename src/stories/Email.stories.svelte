<script module lang="ts">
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
		await expect(email.getByRole('link', { name: 'Answer the invitation' })).toHaveAttribute(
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
	name="Password changed"
	args={{
		content: emails.passwordChanged({ name: 'Ada' }, 'December 7, 2026 at 9:30 AM UTC', url, 'en'),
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

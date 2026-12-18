<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import InvitationCard from '#lib/components/app/invitation-card.svelte';

	const { Story } = defineMeta({
		title: 'App/Invitation card',
		component: InvitationCard,
		tags: ['autodocs'],
		// Each story has a frame of its own on the docs page: its stories share one form.
		parameters: { docs: { story: { inline: false, height: '280px' } } }
	});

	const invitation = {
		id: '01a23c2d-0000-7000-8000-000000000001',
		workspaceName: 'Acme',
		inviterName: 'Ada Lovelace',
		expiresAt: new Date('2026-12-08T12:00:00Z')
	};
</script>

<Story
	name="As member"
	args={{ invitation: { ...invitation, role: 'member' } }}
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByText(m.invitation_heading({ workspace: 'Acme' }))).toBeVisible();
		await expect(
			canvas.getByText(
				m.invitation_summary({ inviter: 'Ada Lovelace', workspace: 'Acme', role: m.role_member() }),
				{ exact: false }
			)
		).toBeVisible();
		await expect(
			canvas.getByRole('button', { name: m.invitation_accept_label({ workspace: 'Acme' }) })
		).toBeEnabled();
		await expect(
			canvas.getByRole('button', { name: m.invitation_decline_label({ workspace: 'Acme' }) })
		).toBeEnabled();
	}}
/>

<Story name="As admin" args={{ invitation: { ...invitation, role: 'admin' } }} />

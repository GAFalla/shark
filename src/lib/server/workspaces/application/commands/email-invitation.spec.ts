import { describe, expect, test, vi } from 'vitest';
import { workspaceA } from '#lib/server/shared/testing.ts';
import type { InvitationSent } from '../../domain/events.ts';
import { emailAddress, type Invitation } from '../../domain/invitation.ts';
import { makeEmailInvitation } from './email-invitation.ts';

const expiresAt = new Date('2026-12-08T12:00:00Z');
const now = () => new Date('2026-12-01T12:00:00Z');

const sent = {
	type: 'workspaces.invitation_sent',
	invitationId: '01a23c2d-0000-7000-8000-000000000001',
	workspaceId: workspaceA,
	workspaceName: 'Acme',
	email: emailAddress('sam@example.com'),
	role: 'member',
	expiresAt: expiresAt.toISOString(),
	inviter: { id: 'ada', name: 'Ada', email: 'ada@example.com' },
	locale: 'en'
} as InvitationSent;

function setup(changes: Partial<Invitation> | undefined) {
	const found = changes && ({ status: 'pending', expiresAt, ...changes } as Invitation);
	const invitationMailer = { sendInvitation: vi.fn(() => Promise.resolve()) };
	const emailInvitation = makeEmailInvitation({
		invitationRepository: { get: () => Promise.resolve(found) },
		invitationMailer,
		now
	});
	return { emailInvitation, invitationMailer };
}

describe('emailing an invitation', () => {
	test('sends it while it is still the one the event describes', async () => {
		const { emailInvitation, invitationMailer } = setup({});
		await emailInvitation(sent);
		expect(invitationMailer.sendInvitation).toHaveBeenCalledWith(sent);
	});

	test('sends nothing once it is cancelled, answered or sent again', async () => {
		for (const changes of [
			undefined,
			{ status: 'canceled' as const },
			{ expiresAt: new Date('2026-12-09T12:00:00Z') }
		]) {
			const { emailInvitation, invitationMailer } = setup(changes);
			await emailInvitation(sent);
			expect(invitationMailer.sendInvitation).not.toHaveBeenCalled();
		}
	});
});

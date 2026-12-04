import type { WorkspaceRole } from '#lib/server/shared/actor.ts';
import type { Brand } from '#lib/server/shared/brand.ts';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { isUuid, type UserId, type WorkspaceId } from '#lib/server/shared/ids.ts';

// An invitation asks someone, by email address, to join a workspace with a role. It is answered
// by whoever signs in with that address, which may be someone who signs up after receiving it.
// Better Auth's invitation table stores it.

export type InvitationId = Brand<string, 'InvitationId'>;

/** An email address, trimmed and in lower case, so one address is always written one way. */
export type EmailAddress = Brand<string, 'EmailAddress'>;

/** The roles someone can be invited with. Ownership is given later, by changing a role. */
export type InvitedRole = Exclude<WorkspaceRole, 'owner'>;

export type InvitationStatus = 'pending' | 'accepted' | 'rejected' | 'canceled';

export type Invitation = {
	readonly id: InvitationId;
	readonly workspaceId: WorkspaceId;
	readonly email: EmailAddress;
	readonly role: InvitedRole;
	readonly status: InvitationStatus;
	readonly expiresAt: Date;
	readonly inviterId: UserId;
	/** Set when the email could not be delivered. */
	readonly undeliverable: boolean;
};

/** How long someone has to answer an invitation. */
export const INVITATION_LIFETIME_DAYS = 7;

export const invitedRoles: readonly InvitedRole[] = ['admin', 'member'];

/** Checks that a value is an invitation id. */
export function invitationId(value: string): InvitationId {
	if (!isUuid(value)) throw new ValidationError('An invitation id must be a UUID');
	return value as InvitationId;
}

/** Checks that a value looks like an email address, and writes it the one way. */
export function emailAddress(value: string): EmailAddress {
	const address = value.trim().toLowerCase();
	// Deliberately loose: the only real test of an address is whether email reaches it.
	if (!/^[^\s@]+@[^\s@]+$/.test(address) || address.length > 254) {
		throw new ValidationError('Not an email address');
	}
	return address as EmailAddress;
}

/** Checks that a role is one someone can be invited with. */
export function invitedRole(value: string): InvitedRole {
	if (!invitedRoles.includes(value as InvitedRole)) {
		throw new ValidationError(`Nobody can be invited as ${value}`);
	}
	return value as InvitedRole;
}

/** An invitation's status as stored. Anything unknown counts as no longer pending. */
export function invitationStatus(stored: string): InvitationStatus {
	return stored === 'pending' || stored === 'accepted' || stored === 'rejected'
		? stored
		: 'canceled';
}

/** When an invitation sent at `now` stops working. */
export function invitationExpiry(now: Date) {
	return new Date(now.getTime() + INVITATION_LIFETIME_DAYS * 24 * 60 * 60 * 1000);
}

/** Whether the invitation can still be answered. */
export function isOpen(invitation: Invitation, now: Date) {
	return invitation.status === 'pending' && invitation.expiresAt > now;
}

/** Whether the invitation is addressed to this email address. */
export function isAddressedTo(invitation: Invitation, email: string) {
	return invitation.email === email.trim().toLowerCase();
}

/** The address already belongs to a member of the workspace, so there is nobody to invite. */
export class AlreadyMemberError extends ValidationError {
	override name = 'AlreadyMemberError';
}

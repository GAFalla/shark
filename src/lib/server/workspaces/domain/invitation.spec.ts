import { describe, expect, test } from 'vitest';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { workspaceA } from '#lib/server/shared/testing.ts';
import {
	emailAddress,
	invitationExpiry,
	invitedRole,
	isAddressedTo,
	isOpen,
	type Invitation
} from './invitation.ts';

const now = new Date('2026-12-01T12:00:00Z');

const invitation = (changes: Partial<Invitation> = {}): Invitation => ({
	id: '01a23c2d-0000-7000-8000-000000000001' as Invitation['id'],
	workspaceId: workspaceA,
	email: emailAddress('sam@example.com'),
	role: 'member',
	status: 'pending',
	expiresAt: invitationExpiry(now),
	inviterId: 'ada' as Invitation['inviterId'],
	undeliverable: false,
	...changes
});

describe('an email address', () => {
	test('is trimmed and written in lower case', () => {
		expect(emailAddress('  Sam@Example.COM ')).toBe('sam@example.com');
	});

	test('needs an @ with something either side', () => {
		for (const value of ['', 'sam', 'sam@', '@example.com', 'sam @example.com']) {
			expect(() => emailAddress(value)).toThrow(ValidationError);
		}
	});
});

describe('an invitation', () => {
	test('invites as admin or member, never owner', () => {
		expect(invitedRole('admin')).toBe('admin');
		expect(invitedRole('member')).toBe('member');
		expect(() => invitedRole('owner')).toThrow(ValidationError);
	});

	test('works for seven days', () => {
		expect(invitationExpiry(now)).toEqual(new Date('2026-12-08T12:00:00Z'));
		expect(isOpen(invitation(), new Date('2026-12-08T11:59:59Z'))).toBe(true);
		expect(isOpen(invitation(), new Date('2026-12-08T12:00:00Z'))).toBe(false);
	});

	test('can only be answered while pending', () => {
		expect(isOpen(invitation({ status: 'accepted' }), now)).toBe(false);
		expect(isOpen(invitation({ status: 'canceled' }), now)).toBe(false);
	});

	test('is addressed to its email, however it is written', () => {
		expect(isAddressedTo(invitation(), 'SAM@example.com ')).toBe(true);
		expect(isAddressedTo(invitation(), 'sam@example.org')).toBe(false);
	});
});

import { expect, test } from 'vitest';
import * as roles from '../../roles.ts';
import { invitedRoles } from './domain/invitation.ts';
import { workspaceRoles } from './domain/member.ts';

// The forms list the roles for the browser, which cannot import the domain. They must be the
// same roles.

test('the roles the forms offer are the roles the domain knows', () => {
	expect(roles.workspaceRoles).toEqual(workspaceRoles);
	expect(roles.invitedRoles).toEqual(invitedRoles);
});

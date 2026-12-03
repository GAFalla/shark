import { describe, expect, test } from 'vitest';
import { ForbiddenError } from './errors.ts';
import { can, demand, permissions, roleGrants, type Resource } from './permissions.ts';
import { testActor } from './testing.ts';

describe('permissions', () => {
	test('owners may do everything', () => {
		const owner = testActor('Olu', 'owner');
		for (const [resource, actions] of Object.entries(permissions)) {
			for (const action of actions) {
				expect(can(owner, resource as Resource, action as never)).toBe(true);
			}
		}
	});

	test('admins may do everything but delete the workspace', () => {
		const admin = testActor('Ari', 'admin');
		expect(can(admin, 'organization', 'delete')).toBe(false);
		expect(can(admin, 'organization', 'update')).toBe(true);
		expect(can(admin, 'note', 'deleteAny')).toBe(true);
	});

	test('members may read and add notes and delete their own, and manage nothing', () => {
		const member = testActor('Mo', 'member');
		expect(can(member, 'note', 'create')).toBe(true);
		expect(can(member, 'note', 'deleteOwn')).toBe(true);
		expect(can(member, 'note', 'deleteAny')).toBe(false);
		expect(can(member, 'member', 'create')).toBe(false);
	});

	test('every role grants only actions that exist', () => {
		for (const grants of Object.values(roleGrants)) {
			for (const [resource, actions] of Object.entries(grants)) {
				const known: readonly string[] = permissions[resource as Resource];
				for (const action of actions) expect(known).toContain(action);
			}
		}
	});

	test('demand refuses with a ForbiddenError', () => {
		expect(() => demand(testActor('Mo'), 'note', 'deleteAny')).toThrow(ForbiddenError);
		expect(() => demand(testActor('Mo'), 'note', 'create')).not.toThrow();
	});
});

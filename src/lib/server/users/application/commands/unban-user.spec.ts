import { describe, expect, test, vi } from 'vitest';
import { NotFoundError } from '#lib/server/shared/errors.ts';
import type { UserId } from '#lib/server/shared/ids.ts';
import { testStaff } from '#lib/server/shared/testing.ts';
import type { User } from '../../domain/user.ts';
import { makeUnbanUser } from './unban-user.ts';

const staff = testStaff('Sam');
const id = '01a23c2d-0000-7000-8000-0000000000ad' as UserId;

function setup(users: User[]) {
	const bans = { unban: vi.fn(() => Promise.resolve()) };
	const userRepository = {
		get: (wanted: UserId) => Promise.resolve(users.find((user) => user.id === wanted))
	};
	return { bans, unbanUser: makeUnbanUser({ userRepository, bans }) };
}

describe('unban user', () => {
	test('lifts their ban', async () => {
		const { bans, unbanUser } = setup([{ id, isStaff: false, banned: true }]);
		await unbanUser(staff, { userId: id });
		expect(bans.unban).toHaveBeenCalledWith(id);
	});

	test('does nothing for someone not banned', async () => {
		const { bans, unbanUser } = setup([{ id, isStaff: false, banned: false }]);
		await unbanUser(staff, { userId: id });
		expect(bans.unban).not.toHaveBeenCalled();
	});

	test('refuses someone who does not exist', async () => {
		const { unbanUser } = setup([]);
		await expect(unbanUser(staff, { userId: id })).rejects.toThrow(NotFoundError);
	});
});

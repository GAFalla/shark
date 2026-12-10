import { describe, expect, test, vi } from 'vitest';
import { ForbiddenError, NotFoundError, ValidationError } from '#lib/server/shared/errors.ts';
import type { UserId } from '#lib/server/shared/ids.ts';
import { testStaff } from '#lib/server/shared/testing.ts';
import type { User } from '../../domain/user.ts';
import { makeBanUser } from './ban-user.ts';

const staff = testStaff('Sam');
const ada: User = {
	id: '01a23c2d-0000-7000-8000-0000000000ad' as UserId,
	isStaff: false,
	banned: false
};
const kim: User = {
	id: '01a23c2d-0000-7000-8000-00000000004b' as UserId,
	isStaff: true,
	banned: false
};

function setup(users: User[]) {
	const bans = { ban: vi.fn(() => Promise.resolve()) };
	const userRepository = {
		get: (id: UserId) => Promise.resolve(users.find((user) => user.id === id))
	};
	return { bans, banUser: makeBanUser({ userRepository, bans }) };
}

describe('ban user', () => {
	test('bans them with the reason, trimmed', async () => {
		const { bans, banUser } = setup([ada]);
		await banUser(staff, { userId: ada.id, reason: ' Sent spam ' });
		expect(bans.ban).toHaveBeenCalledWith(ada.id, 'Sent spam');
	});

	test('refuses another staff member', async () => {
		const { bans, banUser } = setup([kim]);
		await expect(banUser(staff, { userId: kim.id, reason: 'Spam' })).rejects.toThrow(
			ForbiddenError
		);
		expect(bans.ban).not.toHaveBeenCalled();
	});

	test('refuses someone who does not exist', async () => {
		const { banUser } = setup([]);
		await expect(banUser(staff, { userId: ada.id, reason: 'Spam' })).rejects.toThrow(NotFoundError);
	});

	test('needs a reason and a valid id', async () => {
		const { bans, banUser } = setup([ada]);
		await expect(banUser(staff, { userId: ada.id, reason: ' ' })).rejects.toThrow(ValidationError);
		await expect(banUser(staff, { userId: 'ada', reason: 'Spam' })).rejects.toThrow(
			ValidationError
		);
		expect(bans.ban).not.toHaveBeenCalled();
	});
});

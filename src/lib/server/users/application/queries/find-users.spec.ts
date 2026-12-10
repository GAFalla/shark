import { describe, expect, test, vi } from 'vitest';
import type { UserId } from '#lib/server/shared/ids.ts';
import { testStaff } from '#lib/server/shared/testing.ts';
import type { UserSummary } from '../ports/user-read-model.ts';
import { makeFindUsers, USERS_SHOWN } from './find-users.ts';

const staff = testStaff('Sam');

function summary(name: string, more: Partial<UserSummary> = {}): UserSummary {
	return {
		id: name.toLowerCase() as UserId,
		name,
		email: `${name.toLowerCase()}@example.com`,
		emailVerified: true,
		isStaff: false,
		banned: false,
		banReason: null,
		joinedAt: new Date('2026-01-01'),
		workspaces: 1,
		...more
	};
}

describe('find users', () => {
	test('searches for the trimmed text, asking for one more than it shows', async () => {
		const search = vi.fn(() => Promise.resolve([]));
		await makeFindUsers({ userReadModel: { search } })(staff, { search: '  ada ' });
		expect(search).toHaveBeenCalledWith('ada', USERS_SHOWN + 1);
	});

	test('offers a ban or an unban where staff may make one', async () => {
		const found = [
			summary('Ada'),
			summary('Bob', { banned: true, banReason: 'Spam' }),
			summary('Kim', { isStaff: true }),
			{ ...summary('Sam', { isStaff: true }), id: staff.id }
		];
		const { users } = await makeFindUsers({
			userReadModel: { search: () => Promise.resolve(found) }
		})(staff, { search: '' });

		expect(
			users.map(({ name, you, canBan, canUnban }) => ({ name, you, canBan, canUnban }))
		).toEqual([
			{ name: 'Ada', you: false, canBan: true, canUnban: false },
			{ name: 'Bob', you: false, canBan: false, canUnban: true },
			{ name: 'Kim', you: false, canBan: false, canUnban: false },
			{ name: 'Sam', you: true, canBan: false, canUnban: false }
		]);
	});

	test(`shows at most ${USERS_SHOWN}, and says when there were more`, async () => {
		const many = Array.from({ length: USERS_SHOWN + 1 }, (_, index) => summary(`User ${index}`));
		const find = makeFindUsers({ userReadModel: { search: () => Promise.resolve(many) } });

		const result = await find(staff, { search: '' });
		expect(result.users).toHaveLength(USERS_SHOWN);
		expect(result.more).toBe(true);

		const fewer = await makeFindUsers({
			userReadModel: { search: () => Promise.resolve(many.slice(0, USERS_SHOWN)) }
		})(staff, { search: '' });
		expect(fewer.more).toBe(false);
	});
});

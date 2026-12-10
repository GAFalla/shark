import type { StaffActor } from '#lib/server/shared/actor.ts';
import { canBan } from '../../domain/user-policy.ts';
import type { UserReadModel } from '../ports/user-read-model.ts';

/** The most users one search shows. Staff narrow it down by searching. */
export const USERS_SHOWN = 50;

/**
 * Users whose name or email address contains `search`, for staff, with what they may do to
 * each, and whether there were more than USERS_SHOWN.
 */
export function makeFindUsers({ userReadModel }: { userReadModel: Pick<UserReadModel, 'search'> }) {
	return async (staff: StaffActor, input: { search: string }) => {
		// One more than is shown, to tell whether there are more.
		const found = await userReadModel.search(input.search.trim(), USERS_SHOWN + 1);
		return {
			users: found.slice(0, USERS_SHOWN).map((user) => ({
				...user,
				you: user.id === staff.id,
				canBan: !user.banned && canBan(staff, user),
				canUnban: user.banned
			})),
			more: found.length > USERS_SHOWN
		};
	};
}

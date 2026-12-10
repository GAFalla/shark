import type { StaffActor } from '#lib/server/shared/actor.ts';
import { NotFoundError } from '#lib/server/shared/errors.ts';
import { userId } from '#lib/server/shared/ids.ts';
import type { Bans } from '../ports/bans.ts';
import type { UserRepository } from '../ports/user-repository.ts';

/** Lifts a user's ban, for staff, so they can sign in again. Does nothing if they are not banned. */
export function makeUnbanUser({
	userRepository,
	bans
}: {
	userRepository: Pick<UserRepository, 'get'>;
	bans: Pick<Bans, 'unban'>;
}) {
	return async (_staff: StaffActor, input: { userId: string }) => {
		const user = await userRepository.get(userId(input.userId));
		if (!user) throw new NotFoundError('User');
		if (user.banned) await bans.unban(user.id);
	};
}

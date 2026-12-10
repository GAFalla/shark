import type { StaffActor } from '#lib/server/shared/actor.ts';
import { ForbiddenError, NotFoundError } from '#lib/server/shared/errors.ts';
import { userId } from '#lib/server/shared/ids.ts';
import { banReason } from '../../domain/user.ts';
import { canBan } from '../../domain/user-policy.ts';
import type { Bans } from '../ports/bans.ts';
import type { UserRepository } from '../ports/user-repository.ts';

/**
 * Bans a user, for staff: they are signed out everywhere and cannot sign in until unbanned.
 * Their workspaces and what they wrote stay. Banning someone already banned gives the new reason.
 */
export function makeBanUser({
	userRepository,
	bans
}: {
	userRepository: Pick<UserRepository, 'get'>;
	bans: Pick<Bans, 'ban'>;
}) {
	return async (staff: StaffActor, input: { userId: string; reason: string }) => {
		const reason = banReason(input.reason);
		const user = await userRepository.get(userId(input.userId));
		if (!user) throw new NotFoundError('User');
		if (!canBan(staff, user))
			throw new ForbiddenError('Staff cannot ban themselves or other staff');
		await bans.ban(user.id, reason);
	};
}

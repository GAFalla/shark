import type { UserId } from '#lib/server/shared/ids.ts';
import type { User } from '../../domain/user.ts';

// The write side: what commands read to decide on a user. Better Auth makes the changes
// themselves (ports/bans.ts). infrastructure/ implements it; tests pass a fake. Each command
// asks only for the methods it calls, with Pick<UserRepository, …>.

export type UserRepository = {
	/** The user with this id, if there is one. */
	get(id: UserId): Promise<User | undefined>;
};

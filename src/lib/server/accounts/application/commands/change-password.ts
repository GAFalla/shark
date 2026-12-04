import type { Actor } from '#lib/server/shared/actor.ts';
import { WrongPasswordError } from '../../domain/account.ts';
import type { Credentials } from '../ports/credentials.ts';

/**
 * Changes the actor's password, given their current one. Every other session of theirs ends,
 * so a password changed because it leaked also locks out whoever had it.
 */
export function makeChangePassword({
	credentials
}: {
	credentials: Pick<Credentials, 'changePassword'>;
}) {
	return async (_actor: Actor, input: { currentPassword: string; newPassword: string }) => {
		if (!(await credentials.changePassword(input.currentPassword, input.newPassword))) {
			throw new WrongPasswordError('The current password is not right');
		}
	};
}

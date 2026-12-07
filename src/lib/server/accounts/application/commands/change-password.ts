import type { Actor } from '#lib/server/shared/actor.ts';
import type { Clock } from '#lib/server/shared/clock.ts';
import type { EventRecorder } from '#lib/server/shared/events.ts';
import type { UnitOfWork } from '#lib/server/shared/unit-of-work.ts';
import { WrongPasswordError } from '../../domain/account.ts';
import type { AccountEvent } from '../../domain/events.ts';
import type { Credentials } from '../ports/credentials.ts';

/**
 * Changes the actor's password, given their current one. Every other session of theirs ends,
 * so a password changed because it leaked also locks out whoever had it, and they are emailed.
 *
 * Better Auth makes the change in a transaction of its own, so the event cannot share it. It is
 * recorded straight after the change succeeds instead: at worst a notice goes missing, but
 * never one for a change that did not happen.
 */
export function makeChangePassword({
	credentials,
	unitOfWork,
	now
}: {
	credentials: Pick<Credentials, 'changePassword'>;
	unitOfWork: UnitOfWork<{ events: EventRecorder<AccountEvent> }>;
	now: Clock;
}) {
	return async (
		actor: Actor,
		input: { currentPassword: string; newPassword: string; locale: string }
	) => {
		if (!(await credentials.changePassword(input.currentPassword, input.newPassword))) {
			throw new WrongPasswordError('The current password is not right');
		}
		await unitOfWork.run(({ events }) =>
			events.record({
				type: 'accounts.password_changed',
				actor: { id: actor.id, name: actor.name },
				email: actor.email,
				changedAt: now().toISOString(),
				locale: input.locale
			})
		);
	};
}

import type { Actor } from '#lib/server/shared/actor.ts';
import { ForbiddenError } from '#lib/server/shared/errors.ts';
import type { EventRecorder } from '#lib/server/shared/events.ts';
import type { UnitOfWork } from '#lib/server/shared/unit-of-work.ts';
import { WrongPasswordError } from '../../domain/account.ts';
import { deletionBlockers } from '../../domain/account-policy.ts';
import type { AccountEvent } from '../../domain/events.ts';
import type { AccountRepository } from '../ports/account-repository.ts';
import type { Credentials } from '../ports/credentials.ts';

/**
 * Deletes the actor's account, given their password, unless that would leave a workspace with
 * people in it and nobody to run it. Workspaces with nobody else in them go too, and the
 * others' activity says they left.
 */
export function makeDeleteAccount({
	unitOfWork,
	credentials
}: {
	unitOfWork: UnitOfWork<{
		accountRepository: Pick<AccountRepository, 'membershipsOf' | 'delete'>;
		events: EventRecorder<AccountEvent>;
	}>;
	credentials: Pick<Credentials, 'checkPassword' | 'signOut'>;
}) {
	return async (actor: Actor, input: { password: string }) => {
		if (!(await credentials.checkPassword(input.password))) {
			throw new WrongPasswordError("That is not the account's password");
		}

		await unitOfWork.run(async ({ accountRepository, events }) => {
			const memberships = await accountRepository.membershipsOf(actor.id);
			if (deletionBlockers(memberships).length) {
				throw new ForbiddenError('A workspace would be left without an owner');
			}
			await events.record({
				type: 'accounts.account_deleted',
				actor: { id: actor.id, name: actor.name },
				memberships: memberships.map(({ workspaceId, role, members }) => ({
					workspaceId,
					role,
					abandoned: members <= 1
				}))
			});
			await accountRepository.delete(actor.id);
		});

		// The session went with the account; this clears it from the browser too.
		await credentials.signOut();
	};
}

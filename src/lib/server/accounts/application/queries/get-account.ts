import type { Actor } from '#lib/server/shared/actor.ts';
import { deletedWithAccount, deletionBlockers } from '../../domain/account-policy.ts';
import type { AccountReadModel } from '../ports/account-read-model.ts';

/**
 * The actor's account as the account page shows it, with what deleting it would do: the
 * workspaces stopping it, and those that would go with it.
 */
export function makeGetAccount({
	accountReadModel
}: {
	accountReadModel: Pick<AccountReadModel, 'membershipsOf'>;
}) {
	return async (actor: Actor) => {
		const memberships = await accountReadModel.membershipsOf(actor.id);
		const names = (list: typeof memberships) => list.map((membership) => membership.workspaceName);
		return {
			name: actor.name,
			email: actor.email,
			deletion: {
				blockedBy: names(deletionBlockers(memberships)),
				deletes: names(deletedWithAccount(memberships))
			}
		};
	};
}

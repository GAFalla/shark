import type { Actor } from '#lib/server/shared/actor.ts';
import { leaveBlocker } from '../../domain/member-policy.ts';
import type { WorkspaceReadModel } from '../ports/workspace-read-model.ts';

/**
 * Whether the actor may leave the workspace they are working in, and if not, why, so the menu
 * can say so instead of offering something that will be refused.
 */
export function makeLeaveStatus({
	workspaceReadModel
}: {
	workspaceReadModel: Pick<WorkspaceReadModel, 'listFor' | 'ownerCount'>;
}) {
	return async (actor: Actor) => {
		const [memberships, owners] = await Promise.all([
			workspaceReadModel.listFor(actor.id),
			workspaceReadModel.ownerCount(actor.workspace.id)
		]);
		const blocker = leaveBlocker(actor.workspace.role, owners, memberships.length);
		return { canLeave: !blocker, blocker };
	};
}

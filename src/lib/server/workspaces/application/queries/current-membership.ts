import { isUuid, type UserId } from '#lib/server/shared/ids.ts';
import { workspaceId } from '../../domain/workspace.ts';
import type { WorkspaceReadModel } from '../ports/workspace-read-model.ts';

/**
 * The workspace a user is working in: the one their session last chose, if they still belong
 * to it, otherwise the first they joined. It takes the user, not an actor, because it runs
 * while the actor is being built (src/lib/server/access.ts).
 */
export function makeCurrentMembership({
	workspaceReadModel
}: {
	workspaceReadModel: Pick<WorkspaceReadModel, 'membership' | 'firstMembership'>;
}) {
	return async (user: { id: UserId }, input: { activeWorkspaceId?: string | null }) => {
		const active = input.activeWorkspaceId;
		const chosen =
			active && isUuid(active)
				? await workspaceReadModel.membership(user.id, workspaceId(active))
				: undefined;
		return chosen ?? workspaceReadModel.firstMembership(user.id);
	};
}

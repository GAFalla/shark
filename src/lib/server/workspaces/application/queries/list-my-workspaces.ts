import type { Actor } from '#lib/server/shared/actor.ts';
import type { WorkspaceReadModel } from '../ports/workspace-read-model.ts';

/** The workspaces the actor belongs to, by name, marking the one they are working in. */
export function makeListMyWorkspaces({
	workspaceReadModel
}: {
	workspaceReadModel: Pick<WorkspaceReadModel, 'listFor'>;
}) {
	return async (actor: Actor) => {
		const memberships = await workspaceReadModel.listFor(actor.id);
		return memberships.map(({ workspace, role }) => ({
			id: workspace.id,
			name: workspace.name,
			role,
			current: workspace.id === actor.workspace.id
		}));
	};
}

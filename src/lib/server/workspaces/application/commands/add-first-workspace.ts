import type { EventRecorder } from '#lib/server/shared/events.ts';
import type { IdGenerator, UserId } from '#lib/server/shared/ids.ts';
import type { UnitOfWork } from '#lib/server/shared/unit-of-work.ts';
import type { WorkspaceEvent } from '../../domain/events.ts';
import { workspaceId, workspaceName } from '../../domain/workspace.ts';
import type { WorkspaceRepository } from '../ports/workspace-repository.ts';

/**
 * Gives a user their own workspace if they have none yet. It takes the user, not an actor,
 * because it runs while the actor is being built (src/lib/server/access.ts).
 */
export function makeAddFirstWorkspace({
	unitOfWork,
	newId
}: {
	unitOfWork: UnitOfWork<{
		workspaceRepository: Pick<WorkspaceRepository, 'addFirstFor'>;
		events: EventRecorder<WorkspaceEvent>;
	}>;
	newId: IdGenerator;
}) {
	return async (user: { id: UserId; name: string }, input: { name: string }) => {
		const workspace = { id: workspaceId(newId()), name: workspaceName(input.name) };

		return unitOfWork.run(async ({ workspaceRepository, events }) => {
			const { id, added } = await workspaceRepository.addFirstFor(user.id, workspace);
			if (added) {
				await events.record({
					type: 'workspaces.workspace_created',
					workspaceId: id,
					workspaceName: workspace.name,
					actor: { id: user.id, name: user.name }
				});
			}
			return id;
		});
	};
}

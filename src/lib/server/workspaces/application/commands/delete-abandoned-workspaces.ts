import type { WorkspaceId } from '#lib/server/shared/ids.ts';
import type { WorkspaceRepository } from '../ports/workspace-repository.ts';

/**
 * Deletes workspaces that nobody belongs to any more, such as those left when their only member
 * deleted their account. Their notes and everything else in them go too. It takes the ids, not
 * an actor: it reacts to an event (src/lib/server/event-handlers.ts). A workspace someone has
 * joined since is kept.
 */
export function makeDeleteAbandonedWorkspaces({
	workspaceRepository
}: {
	workspaceRepository: Pick<WorkspaceRepository, 'deleteIfEmpty'>;
}) {
	return async (input: { workspaceIds: readonly WorkspaceId[] }) => {
		if (input.workspaceIds.length) await workspaceRepository.deleteIfEmpty(input.workspaceIds);
	};
}

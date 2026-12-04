import type { Actor, WorkspaceRole } from '#lib/server/shared/actor.ts';
import { can } from '#lib/server/shared/permissions.ts';
import type { Member } from './member.ts';

// Who may change whom in a workspace. A workspace always keeps at least one owner, and only
// owners may make someone an owner or change or remove an owner. `owners` is how many the
// workspace has: a command counts them while holding a lock, so two owners cannot demote each
// other at the same moment and leave none.

/** Whether the actor may give `member` the role `to`. */
export function canChangeRole(actor: Actor, member: Member, to: WorkspaceRole, owners: number) {
	if (member.workspaceId !== actor.workspace.id) return false;
	if (!can(actor, 'member', 'update')) return false;
	if ((member.role === 'owner' || to === 'owner') && actor.workspace.role !== 'owner') return false;
	return !(member.role === 'owner' && to !== 'owner' && owners <= 1);
}

/** Whether the actor may remove `member` from the workspace. */
export function canRemoveMember(actor: Actor, member: Member, owners: number) {
	if (member.workspaceId !== actor.workspace.id) return false;
	if (!can(actor, 'member', 'delete')) return false;
	if (member.role === 'owner' && actor.workspace.role !== 'owner') return false;
	return !(member.role === 'owner' && owners <= 1);
}

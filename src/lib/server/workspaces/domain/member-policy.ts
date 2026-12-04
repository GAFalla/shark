import type { Actor, WorkspaceRole } from '#lib/server/shared/actor.ts';
import { can } from '#lib/server/shared/permissions.ts';
import type { Member } from './member.ts';

/** What the rules look at: where the member is, who they are and their role. */
type Membership = Pick<Member, 'workspaceId' | 'userId' | 'role'>;

// Who may change whom in a workspace. A workspace always keeps at least one owner, and only
// owners may make someone an owner or change or remove an owner. `owners` is how many the
// workspace has: a command counts them while holding a lock, so two owners cannot demote each
// other at the same moment and leave none.

/** Whether the actor may give `member` the role `to`. */
export function canChangeRole(actor: Actor, member: Membership, to: WorkspaceRole, owners: number) {
	if (member.workspaceId !== actor.workspace.id) return false;
	if (!can(actor, 'member', 'update')) return false;
	if ((member.role === 'owner' || to === 'owner') && actor.workspace.role !== 'owner') return false;
	return !(member.role === 'owner' && to !== 'owner' && owners <= 1);
}

/** Whether the actor may remove `member` from the workspace. Leaving is its own action. */
export function canRemoveMember(actor: Actor, member: Membership, owners: number) {
	if (member.workspaceId !== actor.workspace.id || member.userId === actor.id) return false;
	if (!can(actor, 'member', 'delete')) return false;
	if (member.role === 'owner' && actor.workspace.role !== 'owner') return false;
	return !(member.role === 'owner' && owners <= 1);
}

/** Why someone cannot leave a workspace, if they cannot. */
export type LeaveBlocker = 'last-owner' | 'only-workspace';

/**
 * Whether a member with `role` may leave a workspace that has `owners` owners, while belonging
 * to `workspaces` workspaces in all. The last owner must hand ownership on first, and nobody
 * leaves their only workspace, since everyone works in one.
 */
export function leaveBlocker(
	role: WorkspaceRole,
	owners: number,
	workspaces: number
): LeaveBlocker | undefined {
	if (role === 'owner' && owners <= 1) return 'last-owner';
	if (workspaces <= 1) return 'only-workspace';
	return undefined;
}

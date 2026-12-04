import type { UserId, WorkspaceId } from '#lib/server/shared/ids.ts';
import type { WorkspaceRole } from '#lib/server/shared/actor.ts';
import type { Member, MemberId } from '../../domain/member.ts';

// The write side for members: what commands need to change who belongs to a workspace.

export type MemberRepository = {
	/** The member, if they belong to this workspace. */
	getInWorkspace(workspaceId: WorkspaceId, id: MemberId): Promise<Member | undefined>;
	/** The user's membership of the workspace, if they have one. */
	getByUser(workspaceId: WorkspaceId, userId: UserId): Promise<Member | undefined>;
	/**
	 * How many owners the workspace has. Locks them until the transaction ends, so two
	 * commands cannot each remove an owner believing another is left. Use it in a unit of work.
	 */
	lockOwners(workspaceId: WorkspaceId): Promise<number>;
	/** How many workspaces the user belongs to. */
	countWorkspacesOf(userId: UserId): Promise<number>;
	add(member: Omit<Member, 'name'>): Promise<void>;
	setRole(id: MemberId, role: WorkspaceRole): Promise<void>;
	remove(id: MemberId): Promise<void>;
};

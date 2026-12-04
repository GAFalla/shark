import type { WorkspaceRole } from '#lib/server/shared/actor.ts';
import type { UserId, WorkspaceId } from '#lib/server/shared/ids.ts';
import type { MemberId } from '../../domain/member.ts';

// The read side for members: what the members page shows.

export type MemberInList = {
	readonly id: MemberId;
	readonly userId: UserId;
	readonly name: string;
	readonly email: string;
	readonly role: WorkspaceRole;
};

export type MemberReadModel = {
	/** The workspace's members, owners first, then by name. */
	listInWorkspace(workspaceId: WorkspaceId): Promise<MemberInList[]>;
};

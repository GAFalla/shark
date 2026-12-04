import type { WorkspaceRole } from '#lib/server/shared/actor.ts';
import type { Brand } from '#lib/server/shared/brand.ts';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { isUuid, type UserId, type WorkspaceId } from '#lib/server/shared/ids.ts';

// A member is a user's place in a workspace, with their role there.

export type MemberId = Brand<string, 'MemberId'>;

export type Member = {
	readonly id: MemberId;
	readonly workspaceId: WorkspaceId;
	readonly userId: UserId;
	/** The user's name, for the events that mention them. */
	readonly name: string;
	readonly role: WorkspaceRole;
};

export const workspaceRoles: readonly WorkspaceRole[] = ['owner', 'admin', 'member'];

/** Checks that a value is a member id. */
export function memberId(value: string): MemberId {
	if (!isUuid(value)) throw new ValidationError('A member id must be a UUID');
	return value as MemberId;
}

/** Checks that a value is a workspace role. */
export function role(value: string): WorkspaceRole {
	if (!workspaceRoles.includes(value as WorkspaceRole)) {
		throw new ValidationError(`There is no role ${value}`);
	}
	return value as WorkspaceRole;
}

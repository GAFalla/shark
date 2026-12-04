import { invitation } from '#lib/server/db/schema.ts';
import type { UserId } from '#lib/server/shared/ids.ts';
import {
	emailAddress,
	invitationId,
	invitationStatus,
	type Invitation
} from '../domain/invitation.ts';
import { workspaceId } from '../domain/workspace.ts';

// How an invitation is stored in Better Auth's invitation table. Shared by the repository and
// the read model.

export const invitationColumns = {
	id: invitation.id,
	workspaceId: invitation.organizationId,
	email: invitation.email,
	role: invitation.role,
	status: invitation.status,
	expiresAt: invitation.expiresAt,
	inviterId: invitation.inviterId,
	undeliverableAt: invitation.undeliverableAt
};

type InvitationRow = {
	id: string;
	workspaceId: string;
	email: string;
	role: string | null;
	status: string;
	expiresAt: Date;
	inviterId: string;
	undeliverableAt: Date | null;
};

/** An invitation from its row. The table's columns are not typed with the app's ids. */
export function toInvitation(row: InvitationRow): Invitation {
	return {
		id: invitationId(row.id),
		workspaceId: workspaceId(row.workspaceId),
		email: emailAddress(row.email),
		// The app only invites as admin or member; anything else stored counts as member.
		role: row.role === 'admin' ? 'admin' : 'member',
		status: invitationStatus(row.status),
		expiresAt: row.expiresAt,
		// The foreign key to the user table is the check.
		inviterId: row.inviterId as UserId,
		undeliverable: row.undeliverableAt !== null
	};
}

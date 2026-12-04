import * as v from 'valibot';
import { m } from '#lib/paraglide/messages.js';
import { invitedRoles, workspaceRoles } from '#lib/roles.ts';

// Shared by the server handlers in members.remote.ts and the forms' client-side checks.

export const inviteSchema = v.object({
	email: v.pipe(
		v.string(),
		v.trim(),
		v.nonEmpty(() => m.email_required()),
		v.email(() => m.email_invalid())
	),
	role: v.picklist(invitedRoles, () => m.invite_role_invalid())
});

export const memberIdSchema = v.object({ memberId: v.pipe(v.string(), v.uuid()) });

export const changeRoleSchema = v.object({
	memberId: v.pipe(v.string(), v.uuid()),
	role: v.picklist(workspaceRoles)
});

export const invitationIdSchema = v.object({ id: v.pipe(v.string(), v.uuid()) });

import * as v from 'valibot';
import { inviteeEmail } from '#lib/auth.schema.ts';
import { m } from '#lib/paraglide/messages.js';
import { invitedRoles, workspaceRoles } from '#lib/roles.ts';

// Shared by the server handlers in members.remote.ts and the forms' client-side checks.

export const inviteSchema = v.object({
	email: inviteeEmail,
	role: v.picklist(invitedRoles, () => m.invite_role_invalid())
});

export const memberIdSchema = v.object({ memberId: v.pipe(v.string(), v.uuid()) });

export const changeRoleSchema = v.object({
	memberId: v.pipe(v.string(), v.uuid()),
	role: v.picklist(workspaceRoles)
});

export const invitationIdSchema = v.object({ id: v.pipe(v.string(), v.uuid()) });

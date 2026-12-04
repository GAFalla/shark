import { command, form, query } from '$app/server';
import { invalid } from '@sveltejs/kit';
import { m } from '#lib/paraglide/messages.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import { authed } from '#lib/server/access.ts';
import { AlreadyMemberError, workspaces } from '#lib/server/workspaces/index.ts';
import {
	changeRoleSchema,
	invitationIdSchema,
	inviteSchema,
	memberIdSchema
} from './members.schema.ts';

// Entry points for the members page. Who may invite, change and remove whom is decided in
// src/lib/server/workspaces/, not here.

export const getMembers = query(authed((actor) => workspaces.listMembers(actor)));

export const inviteMember = form(
	inviteSchema,
	authed(async (actor, { email, role }, issue) => {
		try {
			// The invitation email is written in the inviter's language.
			await workspaces.inviteMember(actor, { email, role, locale: getLocale() });
		} catch (caught) {
			if (caught instanceof AlreadyMemberError) invalid(issue.email(m.invite_already_member()));
			throw caught;
		}
		void getMembers().refresh();
	})
);

export const cancelInvitation = form(
	invitationIdSchema,
	authed(async (actor, { id }) => {
		await workspaces.cancelInvitation(actor, { id });
		void getMembers().refresh();
	})
);

// A command, not a form: the role is chosen from a menu.
export const changeMemberRole = command(
	changeRoleSchema,
	authed(async (actor, { memberId, role }) => {
		await workspaces.changeMemberRole(actor, { memberId, role });
		void getMembers().refresh();
	})
);

export const removeMember = form(
	memberIdSchema,
	authed(async (actor, { memberId }) => {
		await workspaces.removeMember(actor, { memberId });
		void getMembers().refresh();
	})
);

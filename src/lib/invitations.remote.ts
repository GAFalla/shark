import { form, query } from '$app/server';
import { authed } from '#lib/server/access.ts';
import { workspaces } from '#lib/server/workspaces/index.ts';
import { answerInvitationSchema, invitationIdSchema } from './invitations.schema.ts';

// Invitations addressed to the signed-in user, from any workspace: listed on the home page, and
// answered there or on the page the invitation email links to.

export const getMyInvitations = query(authed((actor) => workspaces.listMyInvitations(actor)));

export const getMyInvitation = query(
	invitationIdSchema,
	authed((actor, id) => workspaces.getMyInvitation(actor, { id }))
);

// Accepting switches the user to the workspace, so it refreshes nothing on purpose: every query
// on the page reloads, as when switching from the menu.
export const acceptInvitation = form(
	answerInvitationSchema,
	authed(async (actor, { id }) => {
		await workspaces.acceptInvitation(actor, { id });
	})
);

export const declineInvitation = form(
	answerInvitationSchema,
	authed(async (actor, { id }) => {
		await workspaces.declineInvitation(actor, { id });
		void getMyInvitations().refresh();
		void getMyInvitation(id).refresh();
	})
);

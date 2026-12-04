import { redirect } from '@sveltejs/kit';
import { form, query } from '$app/server';
import { authed } from '#lib/server/access.ts';
import { usersMayCreateWorkspaces, workspaces } from '#lib/server/workspaces/index.ts';
import { createWorkspaceSchema, switchWorkspaceSchema } from '#lib/workspaces.schema.ts';

// Entry points for the workspace switcher in the app shell. Switching or creating a workspace
// changes what every page shows, so these forms refresh nothing themselves: a form that
// refreshes nothing makes SvelteKit reload every query on the page.

export const getWorkspaces = query(
	authed(async (actor) => ({
		list: await workspaces.listMyWorkspaces(actor),
		canCreate: usersMayCreateWorkspaces,
		leave: await workspaces.leaveStatus(actor)
	}))
);

export const switchWorkspace = form(
	switchWorkspaceSchema,
	authed(async (actor, { workspaceId }) => {
		await workspaces.switchWorkspace(actor, { workspaceId });
	})
);

export const createWorkspace = form(
	createWorkspaceSchema,
	authed(async (actor, { name }) => {
		await workspaces.createWorkspace(actor, { name });
	})
);

// Leaving lands on the home page: the page they were on may not be open to them in the
// workspace they move to.
export const leaveWorkspace = form(
	authed(async (actor) => {
		await workspaces.leaveWorkspace(actor);
		redirect(303, '/');
	})
);

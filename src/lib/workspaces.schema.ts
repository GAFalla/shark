import * as v from 'valibot';
import { m } from '#lib/paraglide/messages.js';

// Shared by the server handlers in workspaces.remote.ts and the forms' client-side checks.

/** The longest a workspace name may be. The domain has the same rule; a test keeps them equal. */
const WORKSPACE_NAME_MAX_LENGTH = 100;

export const createWorkspaceSchema = v.object({
	name: v.pipe(
		v.string(),
		v.trim(),
		v.nonEmpty(() => m.workspace_name_required()),
		v.maxLength(WORKSPACE_NAME_MAX_LENGTH, () =>
			m.workspace_name_too_long({ max: WORKSPACE_NAME_MAX_LENGTH })
		)
	)
});

export const switchWorkspaceSchema = v.object({ workspaceId: v.pipe(v.string(), v.uuid()) });

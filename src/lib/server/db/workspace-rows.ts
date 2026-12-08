import { sql } from 'drizzle-orm';
import { pgPolicy, pgRole } from 'drizzle-orm/pg-core';

// Row-level security for the tables whose rows belong to a workspace: the database's own check
// that a query reaches one workspace's rows only, behind the `organization_id` filter each
// adapter already writes. See "Row-level security" in AGENTS.md.
//
// The app's connection acts as APP_ROLE (src/lib/server/db/index.ts), which owns nothing and so
// is held to the policies. Migrations and scripts connect as the owner, which is not.

/** The role the app's queries run as. Made by the migration drizzle/0006_app_role.sql. */
export const APP_ROLE = 'shark_app';

/** The setting that names the workspace a transaction works in: `inWorkspace` in scope.ts. */
export const WORKSPACE_SETTING = 'app.workspace_id';

/** The setting that lets a transaction reach every workspace: `acrossWorkspaces` in scope.ts. */
export const ALL_WORKSPACES_SETTING = 'app.all_workspaces';

/** Drizzle's handle on the role, for the policies. The migration makes it, not drizzle-kit. */
export const appRole = pgRole(APP_ROLE).existing();

/** Whether a row is in reach of the current transaction. */
const inReach = sql.raw(
	`organization_id = current_setting('${WORKSPACE_SETTING}', true) or current_setting('${ALL_WORKSPACES_SETTING}', true) = 'on'`
);

/**
 * The policy every workspace table carries: a row can be read or written only in a transaction
 * working in its workspace, or across all of them on purpose. Without either setting, the table
 * looks empty, so a query that forgot to say where it works finds nothing rather than everything.
 * Add it to the table's extra config: `(table) => [workspaceRows(), index(…)]`.
 */
export const workspaceRows = () =>
	pgPolicy('workspace_rows', {
		for: 'all',
		to: appRole,
		using: inReach,
		withCheck: inReach
	});

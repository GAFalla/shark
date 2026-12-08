import { sql } from 'drizzle-orm';
import { PgTransaction } from 'drizzle-orm/pg-core';
import type { WorkspaceId } from '#lib/server/shared/ids.ts';
import type { Database } from './index.ts';
import { ALL_WORKSPACES_SETTING, WORKSPACE_SETTING } from './workspace-rows.ts';

// Where a query may reach, for the workspace tables' row-level security
// (src/lib/server/db/workspace-rows.ts). An adapter that reads or writes a workspace table runs
// its queries in `inWorkspace`, with the workspace id its method was given; without it, the table
// looks empty. See "Row-level security" in AGENTS.md.
//
// The workspace is a setting of the transaction, so it ends with it, and the next query on the
// same pooled connection cannot inherit it.

/**
 * Runs `work` in a transaction that reaches the rows of one workspace only:
 * `inWorkspace(db, workspaceId, (tx) => tx.select().from(note).where(…))`. Keep the
 * `organization_id` filter in the query too: the database's check is the second wall, not the
 * first.
 */
export function inWorkspace<T>(
	db: Database,
	workspaceId: WorkspaceId,
	work: (tx: Database) => Promise<T>
): Promise<T> {
	return withSetting(db, WORKSPACE_SETTING, workspaceId, work);
}

/**
 * Runs `work` in a transaction that reaches every workspace's rows. Only for what is about no
 * one workspace, such as the staff pages; `scope.spec.ts` lists the files allowed to use it.
 */
export function acrossWorkspaces<T>(db: Database, work: (tx: Database) => Promise<T>): Promise<T> {
	return withSetting(db, ALL_WORKSPACES_SETTING, 'on', work);
}

async function withSetting<T>(
	db: Database,
	name: string,
	value: string,
	work: (tx: Database) => Promise<T>
): Promise<T> {
	// Already in a transaction, such as a unit of work, this makes a savepoint: the setting is
	// undone if `work` fails, and put back if it succeeds, so the rest of the transaction reaches
	// what it did before.
	const nested = db instanceof PgTransaction;
	return db.transaction(async (tx) => {
		const previous = nested ? await get(tx, name) : null;
		await set(tx, name, value);
		const result = await work(tx);
		if (nested) await set(tx, name, previous ?? '');
		return result;
	});
}

/** Sets `name` until the end of the transaction. */
async function set(tx: Database, name: string, value: string) {
	await tx.execute(sql`select set_config(${name}, ${value}, true)`);
}

async function get(tx: Database, name: string) {
	const [row] = await tx.execute<{ value: string | null }>(
		sql`select current_setting(${name}, true) as value`
	);
	return row?.value ?? null;
}

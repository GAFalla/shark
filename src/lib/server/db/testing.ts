import { TransactionRollbackError } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import type { Actor, WorkspaceRole } from '#lib/server/shared/actor.ts';
import type { UserId, WorkspaceId } from '#lib/server/shared/ids.ts';
import { newUuid } from '#lib/server/uuid.ts';
import type { Database } from './index.ts';
import * as schema from './schema.ts';
import { APP_ROLE } from './workspace-rows.ts';

// For `*.db.spec.ts` tests of store adapters, which run against a real Postgres (`pnpm test:db`).

/**
 * Runs `work` in a transaction that is always rolled back, so a test leaves the database as it
 * found it and tests never see each other's rows. It acts as the app's role, as the app does, so
 * the workspace tables' row-level security applies (src/lib/server/db/workspace-rows.ts).
 */
export async function inRolledBackTransaction(work: (tx: Database) => Promise<void>) {
	const url = process.env.DATABASE_URL;
	if (!url) throw new Error('DATABASE_URL is not set. Start the database with `pnpm db:start`.');

	const client = postgres(url, { max: 1, connection: { role: APP_ROLE } });
	try {
		await drizzle(client, { schema }).transaction(async (tx) => {
			await work(tx);
			tx.rollback();
		});
	} catch (caught) {
		if (!(caught instanceof TransactionRollbackError)) throw caught;
	} finally {
		await client.end();
	}
}

/** Adds a user directly, for tests that need rows owned by someone. */
export async function addTestUser(tx: Database, name: string) {
	const id = newUuid() as UserId;
	const email = `${id}@example.com`;
	await tx.insert(schema.user).values({ id, name, email });
	return { id, name, email };
}

/**
 * Adds a user and returns them as an actor in a workspace: a new one of their own (as owner),
 * or `workspace` if given (as a member, or `role`).
 */
export async function addTestActor(
	tx: Database,
	name: string,
	options: { workspace?: Actor['workspace']; role?: WorkspaceRole } = {}
): Promise<Actor> {
	const user = await addTestUser(tx, name);
	const role = options.role ?? (options.workspace ? 'member' : 'owner');
	const createdAt = new Date();

	let workspace = options.workspace;
	if (!workspace) {
		const id = newUuid() as WorkspaceId;
		workspace = { id, name: `${name}'s workspace`, role };
		await tx.insert(schema.organization).values({ id, name: workspace.name, slug: id, createdAt });
	}
	await tx.insert(schema.member).values({
		id: newUuid(),
		organizationId: workspace.id,
		userId: user.id,
		role,
		createdAt
	});

	return { ...user, siteRoles: [], workspace: { id: workspace.id, name: workspace.name, role } };
}

import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { DATABASE_URL } from '$app/env/private';

/** An arbitrary number that identifies this app's migration lock in Postgres. */
const MIGRATION_LOCK = 72_416_903;

/**
 * Applies the migrations in drizzle/ that the database has not had yet. Called once when the
 * server starts (see `init` in hooks.server.ts), so a deployment never runs new code against an
 * old schema.
 *
 * The folder is read from disk at run time, relative to where the server is started, so a
 * deployment must ship drizzle/ beside build/.
 *
 * When several instances start at once, a Postgres lock makes them take turns: the first
 * applies the migrations and the others find nothing left to do.
 */
export async function applyMigrations() {
	// One connection, so the lock and the migrations share it. Closing it releases the lock.
	const sql = postgres(DATABASE_URL, { max: 1, onnotice: () => {} });
	try {
		await sql`select pg_advisory_lock(${MIGRATION_LOCK})`;
		await migrate(drizzle(sql), { migrationsFolder: 'drizzle' });
	} finally {
		await sql.end();
	}
}

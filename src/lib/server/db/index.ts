import type { PgDatabase } from 'drizzle-orm/pg-core';
import { drizzle, type PostgresJsQueryResultHKT } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import { APP_ROLE } from './workspace-rows.ts';
import { DATABASE_URL } from '$app/env/private';

if (!DATABASE_URL) throw new Error('DATABASE_URL is not set');

// Each connection acts as APP_ROLE from the moment it opens, so the workspace tables' policies
// apply to every query the app makes: a workspace table is reached through `inWorkspace` in
// scope.ts, or not at all. Migrations and scripts open connections of their own, as the owner.
const client = postgres(DATABASE_URL, { connection: { role: APP_ROLE } });

export const db = drizzle(client, { schema });

/**
 * What a store adapter takes: the database, or a transaction inside it. Both have the same
 * query API, so a store built on a transaction takes part in it without any change.
 */
export type Database = PgDatabase<PostgresJsQueryResultHKT, typeof schema>;

// The Node server stops taking requests when the host asks it to stop (SIGTERM), then announces
// this event. Open database connections would otherwise keep the process alive until the host
// gives up and kills it.
process.on('sveltekit:shutdown', () => void client.end({ timeout: 5 }));

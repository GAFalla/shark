// Creates the end-to-end tests' database if it does not exist yet (see playwright/database.ts).
// Run by playwright.config.ts before the test server starts; the server then applies the
// migrations to it, as a deployment does.

import postgres from 'postgres';
import { e2eDatabaseUrl } from '../playwright/database.ts';

const target = new URL(e2eDatabaseUrl());
const name = target.pathname.slice(1);

// A database cannot be created from inside itself, so this connects to the server's own
// `postgres` database, which every Postgres server has.
const server = new URL(target);
server.pathname = '/postgres';
const sql = postgres(server.href, { max: 1, onnotice: () => {} });

try {
	const [existing] = await sql`select 1 from pg_database where datname = ${name}`;
	if (!existing) {
		await sql`create database ${sql(name)}`;
		console.log(`Created the end-to-end test database "${name}".`);
	}
} finally {
	await sql.end();
}

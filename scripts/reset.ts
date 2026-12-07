// Starts the local database again from nothing: `pnpm db:reset`. It deletes the app's database,
// creates it empty, applies the migrations and fills it with the sample data from
// scripts/seed.ts. `--empty` leaves out the sample data; `--yes` skips the question.
//
// Only the app's own database goes. The end-to-end tests' database and the mail catcher are
// left as they are. A running `pnpm dev` loses its connections and makes new ones by itself.

import { execFileSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import postgres from 'postgres';

const empty = process.argv.includes('--empty');
const confirmed = process.argv.includes('--yes');

try {
	process.loadEnvFile();
} catch (error) {
	if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
	console.error('DATABASE_URL is not set. Run `pnpm bootstrap` first.');
	process.exit(1);
}

// This deletes data, so it only ever touches a database on this machine.
const target = new URL(databaseUrl);
if (!['localhost', '127.0.0.1', '::1'].includes(target.hostname)) {
	console.error(
		`DATABASE_URL points at ${target.hostname}, not this machine. Refusing to reset it.`
	);
	process.exit(1);
}
const name = decodeURIComponent(target.pathname.slice(1));

if (!confirmed) {
	if (!process.stdin.isTTY) {
		console.error(
			'This deletes the database. Pass --yes to confirm when not typing at a terminal.'
		);
		process.exit(1);
	}
	const terminal = createInterface({ input: process.stdin, output: process.stdout });
	const answer = await terminal.question(
		`This deletes everything in the database "${name}". Carry on? (y/N) `
	);
	terminal.close();
	if (!/^y(es)?$/i.test(answer.trim())) {
		console.log('Nothing changed.');
		process.exit(0);
	}
}

// A database cannot be dropped from inside itself, so this connects to the server's own
// `postgres` database. FORCE ends other connections to it, such as the dev server's.
const server = new URL(target);
server.pathname = '/postgres';
const sql = postgres(server.href, { max: 1, onnotice: () => {} });
try {
	await sql`drop database if exists ${sql(name)} with (force)`;
	await sql`create database ${sql(name)}`;
} finally {
	await sql.end();
}
console.log(`Created "${name}" afresh.`);

const run = (command: string, args: string[]) => execFileSync(command, args, { stdio: 'inherit' });

run('pnpm', ['db:migrate']);
if (!empty) run('node', ['scripts/seed.ts']);

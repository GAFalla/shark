// Gets a fresh clone ready to run: `pnpm bootstrap`. Safe to run again at any time.
//
// 1. Creates .env from .env.example, filling in ORIGIN and a new BETTER_AUTH_SECRET.
//    An existing .env is kept as it is; settings it lacks are listed.
// 2. Starts Postgres and the mail catcher (compose.yaml) and waits until Postgres answers.
// 3. Applies the database migrations.

import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import postgres from 'postgres';

const ENV = '.env';
const EXAMPLE = '.env.example';

/** The names set in an env file, commented-out ones excluded. */
function settingNames(text: string) {
	return [...text.matchAll(/^([A-Z][A-Z0-9_]*)=/gm)].map((match) => match[1]);
}

function step(message: string) {
	console.log(`\n→ ${message}`);
}

function run(command: string, args: string[]) {
	execFileSync(command, args, { stdio: 'inherit' });
}

step('Settings');
const example = readFileSync(EXAMPLE, 'utf8');
if (existsSync(ENV)) {
	const missing = settingNames(example).filter(
		(name) => !settingNames(readFileSync(ENV, 'utf8')).includes(name)
	);
	console.log(`Keeping the existing ${ENV}.`);
	if (missing.length) {
		console.log(`It lacks settings that ${EXAMPLE} has: ${missing.join(', ')}.`);
		console.log(`Copy them across from ${EXAMPLE}; the app will not start without them.`);
	}
} else {
	const env = example
		.replace(/^ORIGIN=.*$/m, 'ORIGIN="http://localhost:5173"')
		.replace(/^BETTER_AUTH_SECRET=.*$/m, `BETTER_AUTH_SECRET="${randomBytes(32).toString('hex')}"`);
	writeFileSync(ENV, env);
	console.log(`Created ${ENV} with a new secret. It is not committed.`);
}

process.loadEnvFile(ENV);

step('Postgres and the mail catcher');
run('docker', ['compose', 'up', '--detach', '--wait']);

// The container can be running before Postgres accepts connections.
const sql = postgres(process.env.DATABASE_URL!, { max: 1, onnotice: () => {} });
for (let attempt = 1; ; attempt++) {
	try {
		await sql`select 1`;
		break;
	} catch (error) {
		if (attempt === 30) throw error;
		await new Promise((resolve) => setTimeout(resolve, 1000));
	}
}
await sql.end();
console.log('Postgres is ready.');

step('Database migrations');
run('pnpm', ['db:migrate']);

console.log(`
Ready.

  pnpm dev                        start the app at http://localhost:5173
  http://localhost:8125           read the emails the app sends
  pnpm auth:make-admin <email>    make an account an admin, after signing up
`);

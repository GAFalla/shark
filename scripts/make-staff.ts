// Makes an existing account staff, one of the people who run the app: `pnpm auth:make-staff <email>`.
// It gives the account Better Auth's site-wide "admin" role. Nobody can promote themselves from
// inside the app, so the first staff member is made this way.

import postgres from 'postgres';

const email = process.argv[2];
if (!email) {
	console.error('Usage: pnpm auth:make-staff <email>');
	process.exit(1);
}

// Locally the connection string is in .env. Elsewhere it is already in the environment.
try {
	process.loadEnvFile();
} catch (error) {
	if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}

const sql = postgres(process.env.DATABASE_URL!);
const updated = await sql`update "user" set role = 'admin' where email = ${email} returning id`;
await sql.end();

if (updated.length === 0) {
	console.error(`No account with the email ${email}. Sign up first, then run this again.`);
	process.exit(1);
}

console.log(`${email} is now staff.`);

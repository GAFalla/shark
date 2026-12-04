// Fills the local database with people, workspaces, notes and activity to try the app with:
// `pnpm db:seed`. Run it again to start them afresh: it first removes everything it made
// before, and nothing else.
//
// Everyone signs in with the password below. Their addresses end in @seed.example, a domain
// that cannot receive email, so nothing is ever sent to a real person.
//
// It writes the tables directly, as a backup restore would, so it records no events: the
// activity it shows is written as entries.

import { hashPassword } from 'better-auth/crypto';
import postgres from 'postgres';
import { v7 as newUuid } from 'uuid';

const PASSWORD = 'seed-password';
const DOMAIN = 'seed.example';

try {
	process.loadEnvFile();
} catch (error) {
	if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
	console.error('DATABASE_URL is not set. Start the database with `pnpm db:start`.');
	process.exit(1);
}

// Sample data belongs on a developer's machine. A database anywhere else is refused unless asked
// for by name.
const host = new URL(databaseUrl).hostname;
if (!['localhost', '127.0.0.1', '::1'].includes(host) && !process.argv.includes('--remote')) {
	console.error(
		`DATABASE_URL points at ${host}, not this machine. Seed data is for local databases; ` +
			'pass --remote if you really mean it.'
	);
	process.exit(1);
}

const people = {
	ada: { name: 'Ada Lovelace', staff: false },
	grace: { name: 'Grace Hopper', staff: true },
	alan: { name: 'Alan Turing', staff: false },
	katherine: { name: 'Katherine Johnson', staff: false }
} as const;
type Person = keyof typeof people;
const email = (person: Person) => `${person}@${DOMAIN}`;

const sql = postgres(databaseUrl, { max: 1, onnotice: () => {} });

try {
	await sql.begin(async (tx) => {
		// Start afresh: the seed's people, and the workspaces that are left with nobody in them,
		// with their notes, invitations and activity.
		await tx`delete from "user" where email like ${`%@${DOMAIN}`}`;
		await tx`delete from organization o where not exists (
			select 1 from member m where m.organization_id = o.id
		)`;

		const now = Date.now();
		const ago = (days: number) => new Date(now - days * 24 * 60 * 60 * 1000);
		const hash = await hashPassword(PASSWORD);

		const ids = {} as Record<Person, string>;
		for (const [person, { name, staff }] of Object.entries(people) as [
			Person,
			(typeof people)[Person]
		][]) {
			const id = newUuid();
			ids[person] = id;
			await tx`insert into "user" (id, name, email, email_verified, role, created_at, updated_at)
				values (${id}, ${name}, ${email(person)}, true, ${staff ? 'admin' : 'user'}, ${ago(30)}, ${ago(30)})`;
			await tx`insert into account (id, account_id, provider_id, user_id, password, created_at, updated_at)
				values (${newUuid()}, ${id}, 'credential', ${id}, ${hash}, ${ago(30)}, ${ago(30)})`;
		}

		const workspace = async (name: string, members: [Person, 'owner' | 'admin' | 'member'][]) => {
			const id = newUuid();
			await tx`insert into organization (id, name, slug, created_at) values (${id}, ${name}, ${id}, ${ago(30)})`;
			for (const [person, role] of members) {
				await tx`insert into member (id, organization_id, user_id, role, created_at)
					values (${newUuid()}, ${id}, ${ids[person]}, ${role}, ${ago(30)})`;
			}
			return id;
		};

		const acme = await workspace('Acme', [
			['ada', 'owner'],
			['grace', 'admin'],
			['alan', 'member']
		]);
		await workspace('Side project', [['ada', 'owner']]);
		await workspace(`${people.katherine.name}'s workspace`, [['katherine', 'owner']]);

		for (const [person, text, days] of [
			['ada', 'Draft the plan for the analytical engine', 6],
			['grace', 'Find the moth in relay 70', 4],
			['alan', 'Can machines think? Notes for the paper', 2],
			['ada', 'Book the room for Thursday', 1]
		] as const) {
			await tx`insert into note (id, organization_id, author_id, text, created_at)
				values (${newUuid()}, ${acme}, ${ids[person]}, ${text}, ${ago(days)})`;
		}

		// Katherine is invited to Acme, so her home page shows an invitation to answer.
		await tx`insert into invitation (id, organization_id, email, role, status, expires_at, created_at, inviter_id)
			values (${newUuid()}, ${acme}, ${email('katherine')}, 'member', 'pending', ${ago(-6)}, ${ago(1)}, ${ids.ada})`;

		// What Acme's activity page shows.
		for (const [person, action, subject, role, days] of [
			['ada', 'workspace.created', 'Acme', null, 30],
			['ada', 'invitation.sent', email('grace'), 'admin', 29],
			['grace', 'member.joined', null, 'admin', 29],
			['ada', 'invitation.sent', email('alan'), 'member', 28],
			['alan', 'member.joined', null, 'member', 28],
			['ada', 'invitation.sent', email('katherine'), 'member', 1]
		] as const) {
			await tx`insert into audit_entry (id, organization_id, event_id, occurred_at, actor_id, actor_name, action, subject, role)
				values (${newUuid()}, ${acme}, ${newUuid()}, ${ago(days)}, ${ids[person]}, ${people[person].name},
					${action}, ${subject}, ${role})`;
		}
	});
} catch (error) {
	if ((error as { code?: string }).code === '42P01') {
		console.error('The tables are missing. Run `pnpm db:migrate` first.');
		process.exit(1);
	}
	throw error;
} finally {
	await sql.end();
}

console.log(`Seeded. Everyone's password is "${PASSWORD}".

  ${email('ada')}        owns Acme and Side project
  ${email('grace')}      admin in Acme, and staff
  ${email('alan')}       member of Acme
  ${email('katherine')}  has her own workspace, and an invitation to Acme`);

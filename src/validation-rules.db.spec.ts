import { readdirSync, readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import * as v from 'valibot';
import { describe, expect, test } from 'vitest';
import {
	email,
	inviteeEmail,
	newEmail,
	newPassword,
	personName as personNameField,
	resetPasswordSchema,
	signInSchema
} from '#lib/auth.schema.ts';
import { invitationIdSchema } from '#lib/invitations.schema.ts';
import { PERSON_NAME_MAX_LENGTH, personName } from '#lib/server/accounts/index.ts';
import { auth, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '#lib/server/auth.ts';
import { db } from '#lib/server/db/index.ts';
import { user } from '#lib/server/db/schema.ts';
import { NOTE_TEXT_MAX_LENGTH, noteId, noteText } from '#lib/server/notes/index.ts';
import { emailAddress } from '#lib/server/shared/email-address.ts';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { workspaceId } from '#lib/server/shared/ids.ts';
import {
	invitationId,
	invitedRole,
	memberId,
	role,
	WORKSPACE_NAME_MAX_LENGTH,
	workspaceName
} from '#lib/server/workspaces/index.ts';
import { BAN_REASON_MAX_LENGTH, banReason, userId } from '#lib/server/users/index.ts';
import { themeSchema } from '#lib/theme.schema.ts';
import { switchWorkspaceSchema, createWorkspaceSchema } from '#lib/workspaces.schema.ts';
import {
	changePasswordSchema,
	deleteAccountSchema
} from './routes/(app)/account/account.schema.ts';
import { pageSchema } from './lib/paging.schema.ts';
import {
	changeRoleSchema,
	invitationIdSchema as memberInvitationIdSchema,
	inviteSchema,
	memberIdSchema
} from './routes/(app)/members/members.schema.ts';
import { noteIdSchema, noteSchema } from './routes/(app)/notes/notes.schema.ts';
import {
	banSchema,
	unbanSchema,
	userSearchSchema
} from './routes/(staff)/staff/users/users.schema.ts';

// The rule behind every field of every schema.
//
// A form's schema (a *.schema.ts file) checks what was typed before it is sent, and again on the
// server, to explain a mistake in the visitor's language. The rule itself is held on the server:
// by a domain function, which every caller of a use case goes through, or by Better Auth. A
// schema that is stricter than its rule turns away input the app would take; one that is looser
// lets through input that fails later with a vague message.
//
// So every field is listed here with the rule it repeats, and tested against it: the same inputs
// must be accepted and refused by both. A field that is not listed fails the first test, which
// names it. A field with no rule of its own (a password checked against the stored one, say) is
// listed with `none` and the reason.
//
// This runs with the database tests because importing a feature opens the database, and because
// the Better Auth checks ask Better Auth itself.

/** The rule a field repeats. */
type Rule =
	| { kind: 'domain'; check: (value: string) => unknown; samples: readonly string[] }
	| { kind: 'password' }
	| { kind: 'none'; why: string };

/** The field repeats a domain function: both must accept and refuse the same samples. */
function domain(check: (value: string) => unknown, samples: readonly string[]): Rule {
	return { kind: 'domain', check, samples };
}

/** The field has no rule of its own to repeat, for the reason given. */
function none(why: string): Rule {
	return { kind: 'none', why };
}

const samples = {
	/** Trimmed text with a longest length. */
	text: (max: number) => [
		'a',
		'  padded  ',
		'',
		'   ',
		'\t\n',
		'a'.repeat(max),
		` ${'a'.repeat(max)} `,
		'a'.repeat(max + 1),
		'é'.repeat(max)
	],
	uuid: [
		'0193a5b0-7e1c-7c3a-9f1e-2b4c6d8e0f12',
		'0193A5B0-7E1C-7C3A-9F1E-2B4C6D8E0F12',
		'0193a5b07e1c7c3a9f1e2b4c6d8e0f12',
		'0193a5b0-7e1c-7c3a-9f1e-2b4c6d8e0f1',
		'g193a5b0-7e1c-7c3a-9f1e-2b4c6d8e0f12',
		' 0193a5b0-7e1c-7c3a-9f1e-2b4c6d8e0f12',
		''
	],
	roles: ['owner', 'admin', 'member', 'Owner', 'guest', ' admin', ''],
	email: [
		'ada@example.com',
		'Ada@Example.COM',
		'  ada@example.com  ',
		"o'brien@example.com",
		'ada+tag@example.co.uk',
		'first.last@example.com',
		'user@xn--r8jz45g.jp',
		'first&last@example.com',
		'user@localhost',
		'josé@example.com',
		'user@例え.jp',
		'a@b',
		'a@b@c',
		'ada @example.com',
		'user@-example.com',
		'.ada@example.com',
		'ada.@example.com',
		"ada'@example.com",
		'ada@example..com',
		'ada@123.123.123.123',
		'ada@example.c',
		'',
		'   ',
		`${'a'.repeat(64)}@${'b'.repeat(185)}.com`,
		`${'a'.repeat(64)}@${'b'.repeat(186)}.com`
	]
};

const rules = new Map<v.GenericSchema, Rule>([
	// Accounts and signing in
	[email, domain(emailAddress, samples.email)],
	[inviteeEmail, domain(emailAddress, samples.email)],
	[newEmail, domain(emailAddress, samples.email)],
	[personNameField, domain(personName, samples.text(PERSON_NAME_MAX_LENGTH))],
	[newPassword, { kind: 'password' }],
	[signInSchema.entries._password, none('Better Auth compares it with the stored password')],
	[signInSchema.entries.redirectTo, none('safeReturnTo (src/lib/server/return-to.ts) checks it')],
	[resetPasswordSchema.entries.token, none('Better Auth checks the token')],
	[
		changePasswordSchema.entries._currentPassword,
		none('Better Auth compares it with the stored password')
	],
	[deleteAccountSchema.entries._password, none('Better Auth compares it with the stored password')],

	// Notes
	[noteSchema.entries.text, domain(noteText, samples.text(NOTE_TEXT_MAX_LENGTH))],
	[noteIdSchema.entries.id, domain(noteId, samples.uuid)],

	// Workspaces, members and invitations
	[
		createWorkspaceSchema.entries.name,
		domain(workspaceName, samples.text(WORKSPACE_NAME_MAX_LENGTH))
	],
	[switchWorkspaceSchema.entries.workspaceId, domain(workspaceId, samples.uuid)],
	[inviteSchema.entries.role, domain(invitedRole, samples.roles)],
	[memberIdSchema.entries.memberId, domain(memberId, samples.uuid)],
	[changeRoleSchema.entries.memberId, domain(memberId, samples.uuid)],
	[changeRoleSchema.entries.role, domain(role, samples.roles)],
	[memberInvitationIdSchema.entries.id, domain(invitationId, samples.uuid)],
	[invitationIdSchema, domain(invitationId, samples.uuid)],

	// Activity
	[pageSchema.entries.before, none('each list reads its own cursors, in its domain')],
	[pageSchema.entries.after, none('each list reads its own cursors, in its domain')],

	// Staff: users
	[
		userSearchSchema.entries.search,
		none('a search, which may hold anything: it only narrows the list')
	],
	[banSchema.entries.userId, domain(userId, samples.uuid)],
	[banSchema.entries.reason, domain(banReason, samples.text(BAN_REASON_MAX_LENGTH))],
	[unbanSchema.entries.userId, domain(userId, samples.uuid)],

	// The theme is a setting of the browser: its list of themes is the whole rule.
	[themeSchema, none('a browser setting with no rule on the server')]
]);

// Every schema in the app. Drizzle's table definitions share the file name, not the purpose.
const schemaModules = import.meta.glob<Record<string, unknown>>(
	['/src/**/*.schema.ts', '!/src/lib/server/db/**'],
	{ eager: true }
);

function isSchema(value: unknown): value is v.GenericSchema {
	return typeof value === 'object' && value !== null && 'kind' in value && value.kind === 'schema';
}

/** The fields a schema is made of, by path: an object's fields, or the schema itself. */
function* fieldsOf(schema: v.GenericSchema, path: string): Generator<[string, v.GenericSchema]> {
	if (schema.type === 'object' && 'entries' in schema) {
		const entries = schema.entries as Record<string, v.GenericSchema>;
		for (const [name, field] of Object.entries(entries)) yield* fieldsOf(field, `${path}.${name}`);
	} else {
		yield [path, schema];
	}
}

/** Every field, with the first path it was found at. A field used in several schemas is one. */
const fields = new Map<v.GenericSchema, string>();
/** Every schema a *.schema.ts file exports, by path. */
const schemas = new Map<string, { readonly async: boolean }>();
for (const [file, exports] of Object.entries(schemaModules)) {
	for (const [name, value] of Object.entries(exports)) {
		if (!isSchema(value)) continue;
		schemas.set(`${file.replace('/src/', '')} › ${name}`, value);
		for (const [path, field] of fieldsOf(value, `${file.replace('/src/', '')} › ${name}`)) {
			if (!fields.has(field)) fields.set(field, path);
		}
	}
}

function schemaAccepts(field: v.GenericSchema, value: string) {
	return v.safeParse(field, value).success;
}

function domainAccepts(check: (value: string) => unknown, value: string) {
	try {
		check(value);
		return true;
	} catch (caught) {
		if (caught instanceof ValidationError) return false;
		throw caught;
	}
}

/**
 * An entry to paste into `rules` for an unlisted field, naming the file to import its schema
 * from. Fill in the domain function and the samples, or use `none('why')` instead.
 */
function entryFor(path: string) {
	const [file, chain] = path.split(' › ');
	const [name, ...names] = chain.split('.');
	const expression = [name, ...names.map((field) => `entries.${field}`)].join('.');
	return `[${expression}, domain(/* its domain function */, samples./* text(max), uuid, roles or email */)], // import ${name} from ${file}`;
}

describe('every schema field', () => {
	test('is listed with the rule behind it', () => {
		const unlisted = [...fields].filter(([field]) => !rules.has(field)).map(([, path]) => path);
		expect(
			unlisted,
			`Add these to the rules in src/validation-rules.db.spec.ts:\n${unlisted.map(entryFor).join('\n')}\n`
		).toEqual([]);
	});

	test('in the list still exists', () => {
		const gone = [...rules]
			.filter(([field]) => !fields.has(field))
			.map(([, rule]) =>
				rule.kind === 'domain' ? rule.check.name : rule.kind === 'none' ? rule.why : rule.kind
			);
		expect(gone, 'Remove these from the rules in src/validation-rules.db.spec.ts').toEqual([]);
	});

	test('is in a *.schema.ts file, where this test can find it', () => {
		// Environment variables are checked with Valibot too, but they are not visitors' input.
		const outside = readdirSync('src', { recursive: true, encoding: 'utf8' })
			.filter((file) => /\.(ts|svelte)$/.test(file) && !/\.(schema|spec)\.ts$/.test(file))
			.filter((file) => file !== 'env.ts' && !file.startsWith('lib/paraglide/'))
			.filter((file) => /from ['"]valibot['"]/.test(readFileSync(`src/${file}`, 'utf8')));
		expect(outside, 'Move these schemas to a *.schema.ts file').toEqual([]);
	});
});

/** The app's own source files, as paths under src/, with their text. */
function sources() {
	return readdirSync('src', { recursive: true, encoding: 'utf8' })
		.filter((file) => /\.(ts|svelte)$/.test(file) && !/\.spec\.ts$/.test(file))
		.filter((file) => !file.startsWith('lib/paraglide/'))
		.map((file) => ({ file, text: readFileSync(`src/${file}`, 'utf8') }));
}

// Forms check what people type in the browser, as they type it (src/lib/form-validation.svelte.ts).
// SvelteKit can also send such a check to the server, where it runs the form's schema before the
// access wrapper and outside the rate limits. These keep that from becoming a way in.
describe('checking forms as people type', () => {
	test('never looks anything up: every schema is synchronous', () => {
		// An async schema could ask the database ("is this address taken?"), and anyone could ask it
		// as often as they liked. Rules that need data belong in the use case, which answers when
		// the form is sent.
		const async = [...schemas].filter(([, schema]) => schema.async).map(([path]) => path);
		expect(async, 'Move these checks into the use case').toEqual([]);
	});

	test('stays in the browser: every validate() call is preflightOnly', () => {
		const calls = sources().flatMap(({ file, text }) =>
			// A schema's own validate (`schema['~standard'].validate`) is not a form's.
			[...text.matchAll(/(?<!\])\.validate\(([^)]*)\)/g)]
				.filter(([, options]) => !/^\s*\{\s*preflightOnly:\s*true\s*\}\s*$/.test(options))
				.map(([call]) => `${file}: ${call}`)
		);
		expect(calls, 'Use formValidation(form) from src/lib/form-validation.svelte.ts').toEqual([]);
	});

	test('is on every form with a schema', () => {
		const without = sources()
			.filter(({ file }) => file.endsWith('.svelte'))
			.filter(
				({ text }) =>
					text.includes('<form') && /\w+Schema\b[^;]*from '[^']+\.schema\.ts'/.test(text)
			)
			// ActionDialog attaches it to the form it renders.
			.filter(
				({ text }) => !text.includes('{@attach formValidation(') && !text.includes('<ActionDialog')
			)
			.map(({ file }) => file);
		expect(without, 'Add {@attach formValidation(form, schema)} to these forms').toEqual([]);
	});

	test('a choice in a form is a FormSelect or a FormRadioGroup', () => {
		// A Select or radio group sent with a form has a `name`. Its choice is state of its own,
		// which the form's reset does not reach: bare, it keeps the last choice once the form is
		// sent and emptied.
		const bare = sources()
			.filter(({ file }) => file.endsWith('.svelte') && !file.startsWith('stories/'))
			.filter(({ file }) => !file.startsWith('lib/components/ui/'))
			.filter(
				({ file }) =>
					file !== 'lib/components/forms/form-select.svelte' &&
					file !== 'lib/components/forms/form-radio-group.svelte'
			)
			.filter(({ text }) => /<(Select|RadioGroup)\.Root\b[^>]*(\bname=|\{name\})/.test(text))
			.map(({ file }) => file);
		expect(
			bare,
			'Use FormSelect or FormRadioGroup from src/lib/components/forms/, which go back to their first choice when the form is reset'
		).toEqual([]);
	});

	test('sets the check in the browser only through formValidation', () => {
		// formValidation holds back what the schema says about empty fields until a submission is
		// refused. A form setting its own preflight schema would skip that.
		const calls = sources()
			.filter(({ file }) => file !== 'lib/form-validation.svelte.ts')
			.filter(({ text }) => text.includes('.preflight('))
			.map(({ file }) => file);
		expect(calls, 'Pass the schema to formValidation(form, schema) instead').toEqual([]);
	});
});

// What happens to something typed and not sent follows from where its form is, and from nothing
// else (src/lib/form-validation.svelte.ts): on a page it is a draft, kept while they move around;
// in a dialog it is forgotten when the dialog closes. So these fail on a form in the wrong place,
// instead of leaving it to behave oddly. AGENTS.md, "App shell", has the rules.
describe('where forms live', () => {
	// On-page forms whose field opens with a value that is a default for something new, such as
	// a title of "Untitled", not something saved. Each with the reason.
	const opensWithADefault: Record<string, string> = {};

	/** The forms with fields to type in that sit on the page itself, not in a dialog. */
	function formsOnPages() {
		return sources()
			.filter(({ file }) => file.endsWith('.svelte') && !file.startsWith('stories/'))
			.filter(({ file }) => file !== 'lib/components/forms/action-dialog.svelte')
			.flatMap(({ file, text }) =>
				[...text.matchAll(/<form\b[\s\S]*?<\/form>/g)]
					.filter((form) => {
						const before = text.slice(0, form.index);
						const opened = before.match(/<(Alert)?Dialog\.Content\b/g)?.length ?? 0;
						const closed = before.match(/<\/(Alert)?Dialog\.Content>/g)?.length ?? 0;
						return opened === closed;
					})
					.map(([form]) => ({
						file,
						typed: /\.as\(\s*'(?!hidden'|submit')/.test(form),
						// A second argument is the value the field opens with, and so is a `value` written
						// on the control by hand.
						opensFilled:
							/\.as\(\s*'(?!hidden'|submit'|checkbox'|radio')[^']+'\s*,/.test(form) ||
							/<(Input|Textarea)\b[^>]*\s(bind:)?value=/.test(form),
						password: /\.as\(\s*'password'/.test(form)
					}))
					.filter(({ typed }) => typed)
			);
	}

	test('a form on a page opens empty: one that changes something saved is in a dialog', () => {
		// Kept as a draft, a changed saved value would look saved when they came back to it.
		const filled = formsOnPages()
			.filter(({ file, opensFilled }) => opensFilled && !(file in opensWithADefault))
			.map(({ file }) => file);
		expect(
			filled,
			'Move the form into an ActionDialog, opened by a button beside the saved value. ' +
				'If the value is a default for something new, list the file in opensWithADefault'
		).toEqual([]);
	});

	test('every file listed as opening with a default still does', () => {
		const filled = new Set(
			formsOnPages()
				.filter(({ opensFilled }) => opensFilled)
				.map(({ file }) => file)
		);
		expect(Object.keys(opensWithADefault).filter((file) => !filled.has(file))).toEqual([]);
	});

	test('a form is emptied by resetting it, never by setting what its fields hold', () => {
		// formValidation keeps what was typed while a form was being sent by refusing the reset
		// that would empty it. Setting a field's value goes round that.
		const allowed: Record<string, string> = {
			'lib/form-validation.svelte.ts': 'forgets a form that has been left',
			'lib/components/auth/sign-in-form.svelte':
				'forgets the password once signed in; the page is left at once',
			'lib/components/auth/sign-up-form.svelte':
				'forgets the password once signed up; the page is left at once'
		};
		const setting = sources()
			.filter(({ file }) => !file.startsWith('stories/') && !file.startsWith('lib/components/ui/'))
			.filter(({ file }) => !/\.(spec|e2e)\.ts$/.test(file))
			.filter(({ text }) => /\bfields(\.\w+)*\.set\(|\.value\s*=\s*['"`]/.test(text))
			.map(({ file }) => file);
		expect(
			setting.filter((file) => !(file in allowed)),
			'Empty the form with form.element.reset() once form.submit() has worked'
		).toEqual([]);
		expect(Object.keys(allowed).filter((file) => !setting.includes(file))).toEqual([]);
	});

	test('in the signed-in app, a password is only typed in a dialog', () => {
		const onPages = formsOnPages()
			.filter(({ file, password }) => password && /^routes\/\((app|staff)\)\//.test(file))
			.map(({ file }) => file);
		expect(onPages, 'Put the form in an ActionDialog, so the password goes when it closes').toEqual(
			[]
		);
	});
});

describe('a refused value', () => {
	// Each message says what to fix. Two for one mistake, such as "Enter your email address."
	// and "Enter an email address in the form name@example.com." for an empty field, read as two things to fix.
	test('gets one message, not one for every check it fails', () => {
		const lengths = [0, PASSWORD_MIN_LENGTH - 1, PASSWORD_MAX_LENGTH + 1];
		const cases = [
			...[...fields].flatMap(([field, path]) => {
				const rule = rules.get(field);
				return rule?.kind === 'domain'
					? rule.samples.map((sample) => ({ field, path, sample }))
					: [];
			}),
			...lengths.map((length) => ({
				field: newPassword,
				path: 'newPassword',
				sample: 'x'.repeat(length)
			}))
		];
		const several = cases
			.map(({ field, path, sample }) => ({
				path,
				sample: sample.length > 40 ? `${sample.slice(0, 40)}… (${sample.length})` : sample,
				messages: v.safeParse(field, sample).issues?.map((issue) => issue.message) ?? []
			}))
			.filter(({ messages }) => messages.length > 1);
		expect(
			several,
			'Stop these fields at the first mistake: v.config(…, { abortPipeEarly: true })'
		).toEqual([]);
	});
});

describe('each field accepts exactly what its rule accepts', () => {
	for (const [field, path] of fields) {
		const rule = rules.get(field);
		if (rule?.kind !== 'domain') continue;
		test(path, () => {
			const disagreements = rule.samples
				.map((sample) => ({
					sample,
					schema: schemaAccepts(field, sample),
					domain: domainAccepts(rule.check, sample)
				}))
				.filter(({ schema, domain }) => schema !== domain);
			expect(disagreements).toEqual([]);
		});
	}

	test('a new password: the lengths Better Auth is set to', () => {
		const lengths = [0, PASSWORD_MIN_LENGTH - 1, PASSWORD_MIN_LENGTH, 64, PASSWORD_MAX_LENGTH];
		const verdicts = [...lengths, PASSWORD_MAX_LENGTH + 1].map((length) => ({
			length,
			accepted: schemaAccepts(newPassword, 'x'.repeat(length))
		}));
		expect(verdicts).toEqual([
			{ length: 0, accepted: false },
			{ length: PASSWORD_MIN_LENGTH - 1, accepted: false },
			{ length: PASSWORD_MIN_LENGTH, accepted: true },
			{ length: 64, accepted: true },
			{ length: PASSWORD_MAX_LENGTH, accepted: true },
			{ length: PASSWORD_MAX_LENGTH + 1, accepted: false }
		]);
	});

	test('a length refused names the limit in its message', () => {
		const limits = [
			{ field: personNameField, length: PERSON_NAME_MAX_LENGTH + 1, limit: PERSON_NAME_MAX_LENGTH },
			{
				field: noteSchema.entries.text,
				length: NOTE_TEXT_MAX_LENGTH + 1,
				limit: NOTE_TEXT_MAX_LENGTH
			},
			{
				field: createWorkspaceSchema.entries.name,
				length: WORKSPACE_NAME_MAX_LENGTH + 1,
				limit: WORKSPACE_NAME_MAX_LENGTH
			},
			{ field: newPassword, length: PASSWORD_MIN_LENGTH - 1, limit: PASSWORD_MIN_LENGTH },
			{ field: newPassword, length: PASSWORD_MAX_LENGTH + 1, limit: PASSWORD_MAX_LENGTH }
		];
		const unnamed = limits
			.map(({ field, length, limit }) => ({
				limit,
				message: v.safeParse(field, 'x'.repeat(length)).issues?.[0]?.message ?? ''
			}))
			.filter(({ limit, message }) => !message.includes(String(limit)));
		expect(unnamed).toEqual([]);
	});
});

/**
 * Better Auth's refusal of a sign-up. It checks the address first and the password's length
 * second, both before it writes anything, so a one-character password makes this safe to call:
 * PASSWORD_TOO_SHORT means the address passed.
 */
async function signUpRefusal(address: string, password = 'x', name = 'Rule check') {
	try {
		await auth.api.signUpEmail({ body: { name, email: address, password } });
	} catch (caught) {
		const body = typeof caught === 'object' && caught && 'body' in caught ? caught.body : undefined;
		const code = typeof body === 'object' && body && 'code' in body ? body.code : undefined;
		return typeof code === 'string' ? code : 'REFUSED';
	}
	throw new Error(`Better Auth signed up ${address} with a one-character password`);
}

describe('Better Auth', () => {
	test('accepts exactly the addresses the domain accepts', async () => {
		// The forms send the address trimmed. Better Auth sets no longest length; the domain's
		// (RFC 5321) is the stricter, so longer addresses are left out.
		const addresses = samples.email
			.map((sample) => sample.trim())
			.filter((address) => address.length <= 254);
		const disagreements = [];
		for (const address of addresses) {
			const betterAuth = (await signUpRefusal(address)) === 'PASSWORD_TOO_SHORT';
			const domain = domainAccepts(emailAddress, address);
			if (betterAuth !== domain) disagreements.push({ address, betterAuth, domain });
		}
		expect(disagreements).toEqual([]);
	});

	test('refuses passwords outside the lengths the forms repeat', async () => {
		const { password } = await auth.$context;
		expect(password.config).toMatchObject({
			minPasswordLength: PASSWORD_MIN_LENGTH,
			maxPasswordLength: PASSWORD_MAX_LENGTH
		});
		const address = 'rule-check@example.com';
		expect(await signUpRefusal(address, 'x'.repeat(PASSWORD_MIN_LENGTH - 1))).toBe(
			'PASSWORD_TOO_SHORT'
		);
		expect(await signUpRefusal(address, 'x'.repeat(PASSWORD_MAX_LENGTH + 1))).toBe(
			'PASSWORD_TOO_LONG'
		);
	});

	test("keeps the domain's rules for a name and an address on every user it writes", async () => {
		const hooks = auth.options.databaseHooks.user;
		const tooLong = 'x'.repeat(PERSON_NAME_MAX_LENGTH + 1);

		// The fields being written are checked and written the domain's way; others are left alone.
		await expect(
			hooks.update.before({ name: '  Ada  ', email: ' Ada@Example.COM ' })
		).resolves.toEqual({ data: { name: 'Ada', email: 'ada@example.com' } });
		await expect(hooks.update.before({ emailVerified: true })).resolves.toEqual({
			data: {}
		});
		await expect(hooks.update.before({ name: tooLong })).rejects.toMatchObject({
			body: { code: 'INVALID_USER' }
		});
		await expect(
			hooks.create.before({ name: 'Ada', email: 'ada@localhost', emailVerified: false })
		).rejects.toMatchObject({ body: { code: 'INVALID_USER' } });

		// And Better Auth runs them: a sign-up with too long a name is refused before it is saved.
		// Should it not be, the account it made is removed.
		const address = `rule-check-${crypto.randomUUID()}@example.com`;
		try {
			expect(await signUpRefusal(address, 'x'.repeat(PASSWORD_MIN_LENGTH), tooLong)).toBe(
				'INVALID_USER'
			);
		} finally {
			await db.delete(user).where(eq(user.email, address));
		}
	});
});

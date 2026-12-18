import { globSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Ask first only when it affects other people or cannot be reversed; do anything else at once,
// with "Undo". See "Deleting and undoing" in AGENTS.md. Whether a change can be reversed is a
// judgement no check can make, so each one is listed here with the answer, and the checks hold
// the screens to it.

const asks = (file: string) => ({ kind: 'asks', file }) as const;
const undo = (file: string) => ({ kind: 'undo', file }) as const;
/** Neither asks nor offers "Undo", because of `why`. */
const plain = (why: string) => ({ kind: 'plain', why }) as const;

const app = 'src/routes/(app)';
const components = 'src/lib/components';

/** Every remote `form` and `command`, with what stands between a slip and a loss. */
const changes: Record<string, ReturnType<typeof asks | typeof undo | typeof plain>[]> = {
	// Their own note can be undone. Anyone else's asks, and is gone.
	removeNote: [undo(`${app}/notes/+page.svelte`), asks(`${app}/notes/+page.svelte`)],
	removeMember: [asks(`${app}/members/members-table.svelte`)],
	// Giving up a role of their own asks. Anyone else's can be changed back.
	changeMemberRole: [asks(`${app}/members/members-table.svelte`)],
	cancelInvitation: [asks(`${app}/members/invitations-table.svelte`)],
	declineInvitation: [asks(`${components}/app/invitation-card.svelte`)],
	leaveWorkspace: [asks(`${components}/app/workspace-switcher.svelte`)],
	deleteAccount: [asks(`${app}/account/delete-account.svelte`)],
	banUser: [asks('src/routes/(staff)/staff/users/users-table.svelte')],

	unbanUser: [plain('they can be banned again')],
	restoreNote: [plain('it is the undo')],
	addNote: [plain('it only adds')],
	inviteMember: [plain('it only adds')],
	createWorkspace: [plain('it only adds')],
	acceptInvitation: [plain('they can leave again')],
	switchWorkspace: [plain('they can switch back')],
	setTheme: [plain('they can change it back')],
	renameAccount: [plain('they can change it back, and typed it in a dialog')],
	changeEmail: [plain('nothing changes until both addresses approve')],
	changePassword: [plain('it takes the current password')],
	requestPasswordReset: [plain('it only sends an email')],
	resetPassword: [plain('it takes the link from an email')],
	signUp: [plain('it only adds')],
	signIn: [plain('they can sign out')],
	signOut: [plain('they can sign in again')]
};

const remote = globSync('src/**/*.remote.ts').flatMap((file) =>
	[...readFileSync(file, 'utf8').matchAll(/export const (\w+) = (?:form|command)\(/g)].map(
		([, name]) => name
	)
);

test('every change is listed, with whether it asks or can be undone', () => {
	expect(
		remote.filter((name) => !(name in changes)),
		'Add these to `changes` in src/deleting-and-undoing.spec.ts'
	).toEqual([]);
	expect(Object.keys(changes).filter((name) => !remote.includes(name))).toEqual([]);
});

describe('the screen keeps to it', () => {
	const held = Object.entries(changes).flatMap(([name, ways]) =>
		ways.flatMap((way) => (way.kind === 'plain' ? [] : [{ name, ...way }]))
	);

	test.each(held)('$name: $kind', ({ name, kind, file }) => {
		const source = readFileSync(file, 'utf8');
		expect(source).toContain(name);
		expect(source).toMatch(
			kind === 'undo' ? /\btoastUndo\(/ : /<(ConfirmDialog|ActionDialog|AlertDialog\.Root)\b/
		);
	});
});

test('a question is a ConfirmDialog, not an AlertDialog put together by hand', () => {
	const byHand: Record<string, string> = {
		'src/lib/components/forms/action-dialog.svelte':
			'it is the shared one for questions that need something typed, such as a password',
		'src/lib/components/forms/confirm-dialog.svelte': 'it is the shared one',
		'src/lib/components/forms/unsaved-changes-dialog.svelte': 'it asks on behalf of other actions'
	};
	const using = globSync('src/{lib,routes}/**/*.svelte')
		.filter((file) => !file.startsWith('src/lib/components/ui/'))
		.filter((file) => readFileSync(file, 'utf8').includes('<AlertDialog.Root'))
		.sort();
	expect(using).toEqual(Object.keys(byHand).sort());
});

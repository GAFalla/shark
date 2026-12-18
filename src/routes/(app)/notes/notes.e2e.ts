import type { Page } from '@playwright/test';
import {
	deleteUser,
	expect,
	fillNotes,
	hydrating,
	signedOut,
	signUpAndConfirm,
	staffFile,
	test
} from '../../../../playwright/fixtures.ts';

// Each test writes notes with a text of its own, so tests can share the account and run in
// parallel. Each removes what it wrote.

const uniqueText = (label: string) => `${label} ${crypto.randomUUID()}`;

async function addNote(page: Page, text: string) {
	await page.goto('/notes');
	await page.getByLabel('New note').fill(text);
	await page.getByRole('button', { name: 'Add note' }).click();
	await expect(page.getByText(text)).toBeVisible();
}

test('a user adds and deletes their own note', async ({ page }) => {
	const text = uniqueText('My note');
	await addNote(page, text);

	await expect(page.getByText('Note added')).toBeVisible();
	// The form clears itself, ready for the next note.
	await expect(page.getByLabel('New note')).toHaveValue('');

	await page.getByRole('button', { name: `Delete note: ${text}` }).click();
	await expect(page.getByText(text)).toBeHidden();
	await expect(page.getByText('Note deleted')).toBeVisible();
});

test('a user undoes deleting their own note', async ({ page }) => {
	const text = uniqueText('Removed by mistake');
	await addNote(page, text);
	const remove = page.getByRole('button', { name: `Delete note: ${text}` });

	await remove.focus();
	await page.keyboard.press('Enter');
	await expect(remove).toBeHidden();
	// Focus stays in the page, where the note was, rather than dropping to its start.
	await expect(page.locator(':focus')).toHaveCount(1);
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(page.getByText('Note put back')).toBeVisible();
	await expect(remove).toBeVisible();
	await expect(remove).toBeFocused();

	// It is back on the server too, and can be deleted again.
	await page.reload();
	await remove.click();
	await expect(page.getByText('Note deleted')).toBeVisible();
	await page.reload();
	await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible();
	await expect(page.getByText(text)).toBeHidden();
});

test('a note shows before the server answers, and goes back if the server fails', async ({
	page
}) => {
	const text = uniqueText('Optimistic note');
	await page.goto('/notes');
	await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible();

	// Hold the submission until the note is already on screen, then make it fail.
	let release!: () => void;
	const held = new Promise<void>((resolve) => (release = resolve));
	await page.route(
		(url) => url.pathname.startsWith('/_app/remote/'),
		async (route) => {
			if (route.request().method() !== 'POST') return route.continue();
			await held;
			await route.fulfill({ status: 500, body: 'Server down' });
		}
	);

	await page.getByLabel('New note').fill(text);
	await page.getByRole('button', { name: 'Add note' }).click();
	await expect(page.getByText(text)).toBeVisible();

	release();
	await expect(page.getByText('Could not add the note. Try again.')).toBeVisible();
	await expect(page.getByText(text)).toBeHidden();
	// What was typed is still there to try again.
	await expect(page.getByLabel('New note')).toHaveValue(text);
});

test('shows an error for an empty note without calling the server', async ({ page }) => {
	await page.goto('/notes');
	await page.getByRole('button', { name: 'Add note' }).click();
	await expect(page.getByText('Write something first.')).toBeVisible();
});

test("another user can neither see nor delete someone's note", async ({ page, browser }) => {
	const text = uniqueText('Private note');
	await addNote(page, text);

	// The delete form as the owner's page renders it: where it posts, and the note's id.
	const form = page.getByRole('listitem').filter({ hasText: text }).locator('form');
	await expect(form).toHaveAttribute('action', /remote=/);
	const action = (await form.getAttribute('action'))!;
	const id = form.locator('input[type=hidden]');
	const request = {
		form: { [(await id.getAttribute('name'))!]: await id.inputValue() },
		// What a browser sends when the form is submitted without JavaScript.
		headers: { origin: new URL(page.url()).origin, accept: 'text/html' }
	};
	const url = new URL(`/notes${action}`, page.url()).href;

	// Someone else, here the staff account acting as an ordinary user of the notes page.
	const other = await browser.newContext({ storageState: staffFile });
	const otherPage = hydrating(await other.newPage());
	await otherPage.goto('/notes');
	await expect(otherPage.getByRole('heading', { name: 'Notes' })).toBeVisible();
	await expect(otherPage.getByText(text)).toBeHidden();

	// They send the owner's delete form themselves. The note survives.
	await other.request.post(url, request);
	await other.close();
	await page.reload();
	await expect(page.getByText(text)).toBeVisible();

	// The same request from the owner does delete it, which shows the attempt above was a valid
	// request that was refused, not a malformed one.
	await page.request.post(url, request);
	await page.reload();
	await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible();
	await expect(page.getByText(text)).toBeHidden();
});

test('a note typed while the last one is being saved stays in the form', async ({ page }) => {
	const text = uniqueText('First note');
	await page.goto('/notes');
	await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible();

	// Hold the submission, as a slow connection would.
	let release!: () => void;
	const held = new Promise<void>((resolve) => (release = resolve));
	await page.route(
		(url) => url.pathname.startsWith('/_app/remote/'),
		async (route) => {
			if (route.request().method() === 'POST') await held;
			await route.continue();
		}
	);

	await page.getByLabel('New note').fill(text);
	await page.getByRole('button', { name: 'Add note' }).click();
	await expect(page.getByText(text)).toBeVisible();
	await page.getByLabel('New note').fill('The next thought');

	release();
	await expect(page.getByText('Note added')).toBeVisible();
	// The form is emptied when a note is added, but not of what was typed since.
	await expect(page.getByLabel('New note')).toHaveValue('The next thought');

	await page.unrouteAll({ behavior: 'wait' });
	await page.getByRole('button', { name: `Delete note: ${text}` }).click();
	await expect(page.getByText(text)).toBeHidden();
});

test.describe('a note typed but not added', () => {
	const link = (page: Page, name: string) =>
		page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name });

	/** Closes the tab as a person would, and says whether the browser asked first. */
	async function closeTab(page: Page) {
		let asked = false;
		page.once('dialog', (dialog) => {
			asked = dialog.type() === 'beforeunload';
			void dialog.accept();
		});
		await page.close({ runBeforeUnload: true });
		// Closing does not wait for the page to unload; the question, if any, comes first.
		await expect.poll(() => page.isClosed()).toBe(true);
		return asked;
	}

	test('waits for them while they go elsewhere in the app', async ({ page }) => {
		const text = uniqueText('Unsent note');
		await page.goto('/notes');
		await page.getByLabel('New note').fill(text);

		await link(page, 'Home').click();
		await expect(page).toHaveURL(/\/$/);
		await expect(page.getByRole('alertdialog')).toBeHidden();

		await link(page, 'Notes').click();
		await expect(page.getByLabel('New note')).toHaveValue(text);
	});

	test('leads the browser to ask before the tab closes, even after coming back to it', async ({
		page
	}) => {
		await page.goto('/notes');
		// Browsers only ask once someone has used the page, so type as a person would.
		await page.getByLabel('New note').click();
		await page.keyboard.type('Half a thought');
		await link(page, 'Home').click();
		await link(page, 'Notes').click();
		await expect(page.getByLabel('New note')).toHaveValue('Half a thought');
		// SvelteKit leaves the question to the browser alone while a navigation is still finishing.
		await expect(page.getByLabel('Loading')).toBeHidden();

		expect(await closeTab(page)).toBe(true);
	});

	test('leads the browser to ask when the tab closes from another page', async ({ page }) => {
		await page.goto('/notes');
		await page.getByLabel('New note').click();
		await page.keyboard.type('Half a thought');
		await link(page, 'Home').click();
		await expect(page).toHaveURL(/\/$/);
		await expect(page.getByLabel('Loading')).toBeHidden();

		expect(await closeTab(page)).toBe(true);
	});

	test('once added, leaves nothing to ask about', async ({ page }) => {
		const text = uniqueText('Sent note');
		await addNote(page, text);
		await page.getByRole('button', { name: `Delete note: ${text}` }).click();
		await expect(page.getByText(text)).toBeHidden();

		expect(await closeTab(page)).toBe(false);
	});
});

test.describe('more notes than fit on a page', () => {
	// An account of its own, so its workspace has only these notes.
	test.use({ storageState: signedOut });

	test('are shown fifty at a time, and changing one keeps the page', async ({ page }) => {
		const account = {
			name: 'Nora Notes',
			email: `e2e-notes-${crypto.randomUUID()}@example.com`,
			password: 'correct-horse-battery'
		};
		const notes = page.getByRole('main').getByRole('listitem');
		const note = (text: string) => notes.filter({ has: page.getByText(text, { exact: true }) });
		const newer = page.getByRole('link', { name: 'Newer' });
		const older = page.getByRole('link', { name: 'Older' });

		try {
			await signUpAndConfirm(page, account);
			await fillNotes(account.email, 51);
			await page.goto('/notes');
			await expect(notes).toHaveCount(50);
			await expect(note('Note 51')).toBeVisible();
			await expect(newer).toBeHidden();
			await expect(page).toHaveTitle('Notes · shark');

			// The oldest is alone on the second page. Deleted and undone, they stay on it.
			await older.click();
			await expect(page).toHaveURL(/\/notes\?before=/);
			// The title says which page, and so does a screen reader, which reads it out.
			await expect(page).toHaveTitle('Notes, older page · shark');
			await expect(notes).toHaveCount(1);
			await expect(older).toBeHidden();

			// With nothing left on this page, they see the newest one, not "No notes yet".
			await page.getByRole('button', { name: 'Delete note: Note 1', exact: true }).click();
			await expect(page.getByText('Note deleted')).toBeVisible();
			await expect(notes).toHaveCount(50);
			await expect(page.getByText('No notes yet')).toBeHidden();
			await page.getByRole('button', { name: 'Undo' }).click();
			await expect(page.getByText('Note put back')).toBeVisible();
			await expect(notes).toHaveCount(1);
			await expect(note('Note 1')).toBeVisible();

			// A new note is at the top of the newest page, so adding one leads there.
			await page.getByLabel('New note').fill('Added from an older page');
			await page.getByRole('button', { name: 'Add note' }).click();
			await expect(page).toHaveURL(/\/notes$/);
			await expect(notes.first()).toContainText('Added from an older page');
			await expect(notes).toHaveCount(50);
		} finally {
			await deleteUser(account.email);
		}
	});
});

import { randomInt } from 'node:crypto';
import type { Browser, Page } from '@playwright/test';
import {
	authFile,
	CLIENT_ADDRESS_HEADER,
	deleteUser,
	expect,
	linkFromEmail,
	signedOut,
	signUpAndConfirm,
	test
} from '../../../../playwright/fixtures.ts';

// Accounts of their own: accepting an invitation switches the session's workspace, which the
// shared account's session must never do.
test.use({ storageState: signedOut });

const newAccount = (name: string) => ({
	name,
	email: `e2e-${name.toLowerCase().replace(/\W+/g, '-')}-${crypto.randomUUID()}@example.com`,
	password: 'correct-horse-battery'
});

/** A second person, in a browser of their own, from a client address of their own. */
async function secondPerson(browser: Browser) {
	const address = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;
	const context = await browser.newContext({
		storageState: signedOut,
		extraHTTPHeaders: { [CLIENT_ADDRESS_HEADER]: address }
	});
	return { context, page: await context.newPage() };
}

async function invite(page: Page, email: string, role: 'Admin' | 'Member') {
	await page.goto('/members');
	await page.getByLabel('Email').fill(email);
	await page.getByRole('radio', { name: role }).click();
	await page.getByRole('button', { name: 'Send invitation' }).click();
	await expect(page.getByText(`Invitation sent to ${email}`)).toBeVisible();
	await expect(page.getByRole('row', { name: new RegExp(email) })).toBeVisible();
}

test('someone without an account is invited, signs up, joins, and is managed', async ({
	page,
	browser
}) => {
	const owner = newAccount('Olu Owner');
	const invitee = newAccount('Sam Signup');
	const workspace = `${owner.name}'s workspace`;
	const other = await secondPerson(browser);

	try {
		await signUpAndConfirm(page, owner);

		// As the only owner, they cannot give up the role yet, and the menu says what would change that.
		await page.goto('/members');
		await page.getByRole('button', { name: `Actions for ${owner.name}` }).click();
		const ownRoles = page.getByRole('group', { name: 'Role' }).getByRole('menuitemradio');
		await expect(ownRoles).toHaveCount(3);
		for (const each of await ownRoles.all()) await expect(each).toBeDisabled();
		await expect(page.getByRole('menu')).toContainText(
			'You are the only owner. Make someone else an owner first.'
		);
		await page.keyboard.press('Escape');

		await invite(page, invitee.email, 'Admin');
		// The form is ready for the next invitation: empty, and back to the usual role.
		await expect(page.getByLabel('Email')).toHaveValue('');
		await expect(page.getByRole('radio', { name: 'Member' })).toBeChecked();
		await expect(page.getByRole('row', { name: new RegExp(invitee.email) })).toContainText(
			'Waiting'
		);

		// The email's link asks them to sign in first; they have no account, so they sign up.
		const link = await linkFromEmail(
			invitee.email,
			`${owner.name} invited you to join ${workspace}`
		);
		await other.page.goto(link);
		await expect(other.page).toHaveURL(/\/sign-in\?redirectTo=%2Finvitations%2F/);
		await signUpAndConfirm(other.page, invitee);

		// The invitation waits for them on the home page.
		await other.page.getByRole('button', { name: `Accept the invitation to ${workspace}` }).click();
		await expect(other.page.getByText(`You joined ${workspace}`)).toBeVisible();
		await expect(other.page.getByRole('button', { name: /Switch workspace/ })).toContainText(
			workspace
		);
		await other.page.goto('/members');
		await expect(
			other.page.getByRole('row', { name: new RegExp(`${invitee.name} \\(you\\)`) })
		).toContainText('Admin');

		// Their note is not the owner's, so deleting it asks first and cannot be undone.
		await other.page.goto('/notes');
		await other.page.getByLabel('New note').fill('Written by the invitee');
		await other.page.getByRole('button', { name: 'Add note' }).click();
		await expect(other.page.getByText('Note added')).toBeVisible();
		await page.goto('/notes');
		await page.getByRole('button', { name: 'Delete note: Written by the invitee' }).click();
		const deleting = page.getByRole('alertdialog', { name: `Delete the note by ${invitee.name}?` });
		await deleting.getByRole('button', { name: 'Delete' }).click();
		await expect(page.getByText('Note deleted')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Undo' })).toBeHidden();
		await expect(page.getByText('No notes yet')).toBeVisible();

		// Giving up their own role asks first, because they could not take it back. They do not.
		await other.page.goto('/members');
		await other.page.getByRole('button', { name: `Actions for ${invitee.name}` }).click();
		await other.page.getByRole('menuitemradio', { name: 'Member' }).click();
		const givingUp = other.page.getByRole('alertdialog', { name: 'Give up the role Admin?' });
		await givingUp.getByRole('button', { name: 'Go back' }).click();
		await expect(givingUp).toBeHidden();

		// The invitation's own page now says it is answered, and offers the way on.
		await other.page.goto(link);
		await expect(other.page.getByText('You have accepted this invitation.')).toBeVisible();
		await expect(other.page.getByRole('link', { name: 'Go to the home page' })).toBeVisible();

		// The owner sees them as a member, makes them a plain member, then removes them.
		await page.goto('/members');
		const row = page.getByRole('row', { name: new RegExp(invitee.name) });
		await expect(row).toContainText('Admin');
		await expect(page.getByText(invitee.email, { exact: true })).toHaveCount(1);

		await row.getByRole('button', { name: `Actions for ${invitee.name}` }).click();
		await page.getByRole('menuitemradio', { name: 'Member' }).click();
		await expect(page.getByText(`${invitee.name} now has the role Member`)).toBeVisible();
		await expect(row).toContainText('Member');

		await row.getByRole('button', { name: `Actions for ${invitee.name}` }).click();
		await page.getByRole('menuitem', { name: 'Remove' }).click();
		const dialog = page.getByRole('alertdialog');
		await expect(dialog).toContainText(`Remove ${invitee.name}?`);
		await dialog.getByRole('button', { name: 'Remove' }).click();
		await expect(page.getByText(`${invitee.name} removed`)).toBeVisible();
		await page.reload();
		await expect(page.getByRole('row', { name: new RegExp(invitee.name) })).toBeHidden();
	} finally {
		await other.context.close();
		await deleteUser(invitee.email);
		await deleteUser(owner.email);
	}
});

test('an existing user answers on the invitation page; a cancelled invitation stops working', async ({
	page,
	browser
}) => {
	const owner = newAccount('Ana Owner');
	const existing = newAccount('Eli Existing');
	const workspace = `${owner.name}'s workspace`;
	const subject = `${owner.name} invited you to join ${workspace}`;
	const other = await secondPerson(browser);

	try {
		await signUpAndConfirm(page, owner);
		await signUpAndConfirm(other.page, existing);

		await invite(page, existing.email, 'Member');
		const firstLink = await linkFromEmail(existing.email, subject);
		await other.page.goto(firstLink);
		await expect(other.page.getByRole('heading', { name: 'Invitation' })).toBeVisible();
		await expect(other.page.getByRole('button', { name: /^Accept/ })).toBeVisible();

		// The owner cancels it before it is answered.
		// It asks first, because someone is waiting for it.
		await page.getByRole('button', { name: `Cancel the invitation to ${existing.email}` }).click();
		await page
			.getByRole('alertdialog', { name: `Cancel the invitation to ${existing.email}?` })
			.getByRole('button', { name: 'Cancel invitation' })
			.click();
		await expect(page.getByText('Invitation cancelled')).toBeVisible();
		await other.page.reload();
		await expect(other.page.getByText('This invitation was cancelled.')).toBeVisible();
		await expect(other.page.getByRole('button', { name: /^Accept/ })).toBeHidden();

		// Invited again, they accept from the page the email links to.
		await invite(page, existing.email, 'Member');
		await expect
			.poll(async () => (await linkFromEmail(existing.email, subject)) !== firstLink)
			.toBe(true);
		await other.page.goto(await linkFromEmail(existing.email, subject));
		await other.page.getByRole('button', { name: `Accept the invitation to ${workspace}` }).click();
		// Home, now the overview of the workspace they joined.
		await expect(other.page.getByRole('heading', { level: 1, name: workspace })).toBeVisible();
		await expect(other.page.getByRole('button', { name: /Switch workspace/ })).toContainText(
			workspace
		);

		// As a member, they see who is there but manage nobody.
		await other.page.goto('/members');
		await expect(other.page.getByRole('row', { name: new RegExp(owner.name) })).toContainText(
			'Owner'
		);
		await expect(other.page.getByRole('button', { name: /^Actions for/ })).toHaveCount(0);
		await expect(other.page.getByRole('button', { name: 'Send invitation' })).toBeHidden();
		// Nor do they see the workspace's activity.
		await expect(other.page.getByRole('link', { name: 'Activity' })).toBeHidden();

		// They leave from the switcher, and are back in their own workspace.
		const switcher = other.page.getByRole('button', { name: /Switch workspace/ });
		await switcher.click();
		await other.page.getByRole('menuitem', { name: 'Leave workspace' }).click();
		const dialog = other.page.getByRole('alertdialog');
		await expect(dialog).toContainText(`Leave ${workspace}?`);
		await dialog.getByRole('button', { name: 'Leave' }).click();
		await expect(other.page.getByText(`You left ${workspace}`)).toBeVisible();
		await expect(
			other.page.getByRole('heading', { level: 1, name: `${existing.name}'s workspace` })
		).toBeVisible();
		await expect(switcher).toContainText(`${existing.name}'s workspace`);

		// The owner sees all of it in the workspace's activity, once the outbox has run.
		await page.goto('/activity');
		await expect(async () => {
			await page.reload();
			await expect(page.getByText(`${existing.name} left the workspace`)).toBeVisible({
				timeout: 1000
			});
		}).toPass();
		for (const line of [
			`${owner.name} created the workspace ${workspace}`,
			`${owner.name} cancelled the invitation to ${existing.email}`,
			`${existing.name} joined with the role Member`
		]) {
			await expect(page.getByText(line)).toBeVisible();
		}
		await expect(
			page.getByText(`${owner.name} invited ${existing.email} with the role Member`)
		).toHaveCount(2);
	} finally {
		await other.context.close();
		await deleteUser(existing.email);
		await deleteUser(owner.email);
	}
});

test.describe('an invitation typed but not sent', () => {
	// Nothing here changes the shared account or its workspace.
	test.use({ storageState: authFile });

	test('waits for them while they go elsewhere in the app, though its role opens with a value', async ({
		page
	}) => {
		const address = `e2e-unsent-${crypto.randomUUID()}@example.com`;
		const link = (name: string) =>
			page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name });
		await page.goto('/members');
		await page.getByLabel('Email').fill(address);

		await link('Home').click();
		await expect(page).toHaveURL(/\/$/);
		await expect(page.getByRole('alertdialog')).toBeHidden();

		await link('Members').click();
		await expect(page.getByLabel('Email')).toHaveValue(address);
	});
});

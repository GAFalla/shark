import { expect, test } from '@playwright/test';
import postgres from 'postgres';

const email = `e2e-${Date.now()}@example.com`;
const password = 'correct-horse-battery';

test.afterAll(async () => {
	// Remove the account this run created. Sessions and credentials cascade.
	process.loadEnvFile();
	const sql = postgres(process.env.DATABASE_URL!);
	await sql`delete from "user" where email = ${email}`;
	await sql.end();
});

test('sign up, sign out, then sign in again', async ({ page }) => {
	await page.goto('/sign-up');
	await page.getByLabel('Name').fill('Ada Tester');
	await page.getByLabel('Email').fill(email);
	await page.getByLabel('Password').fill(password);
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page.getByText(`Signed in as Ada Tester (${email}).`)).toBeVisible();

	await page.getByRole('button', { name: 'Sign out' }).click();
	await expect(page).toHaveURL(/\/sign-in$/);

	await page.getByLabel('Email').fill(email);
	await page.getByLabel('Password').fill('not-the-password');
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(page.getByText('Email or password is incorrect.')).toBeVisible();

	await page.getByLabel('Password').fill(password);
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(page.getByText(`Signed in as Ada Tester (${email}).`)).toBeVisible();
});

test('shows field errors without calling the server', async ({ page }) => {
	await page.goto('/sign-up');
	await page.getByLabel('Email').fill('not-an-email');
	await page.getByLabel('Password').fill('short');
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page.getByText('Enter your name.')).toBeVisible();
	await expect(page.getByText('Enter a valid email address.')).toBeVisible();
	await expect(page.getByText('Use at least 8 characters.')).toBeVisible();
});

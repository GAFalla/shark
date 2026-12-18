import {
	CLIENT_ADDRESS_HEADER,
	countEmails,
	deleteUser,
	expect,
	hydrating,
	linkFromEmail,
	rateLimitCount,
	sharedUser,
	signedOut,
	signUpAndConfirm,
	test
} from '../../playwright/fixtures.ts';

/** An account for one test, for flows that the shared account must not go through. */
const newAccount = (label: string) => ({
	name: 'Ada Tester',
	email: `e2e-${label}-${crypto.randomUUID()}@example.com`,
	password: 'correct-horse-battery'
});

test.describe('signed in', () => {
	test('the public pages send the visitor back to the app', async ({ page }) => {
		await page.goto('/sign-in');
		await expect(page).toHaveURL(/\/$/);
		await page.goto('/sign-up');
		await expect(page).toHaveURL(/\/$/);
		// Or to the page named in the address, if it is on this app.
		await page.goto('/sign-in?redirectTo=%2Fnotes');
		await expect(page).toHaveURL(/\/notes$/);
		await page.goto(`/sign-in?redirectTo=${encodeURIComponent('//evil.example/')}`);
		await expect(page).toHaveURL(/^http:\/\/localhost:4173\/$/);
	});

	test('a public endpoint answers a signed-in caller instead of sending them away', async ({
		page
	}) => {
		const response = await page.request.get('/health', { maxRedirects: 0 });
		expect(response.status()).toBe(200);
		expect(await response.json()).toEqual({ status: 'ok' });
	});

	test('a private remote function answers the user and refuses anyone else', async ({
		page,
		browser
	}) => {
		// Work out the URL of `getUser` in auth.remote.ts from the sign-in form beside it, as a
		// signed-out visitor sees it. Once hydrated, the form's action is URL-encoded:
		// `?/remote=<file>%2FsignIn`.
		const anonymous = await browser.newContext({ storageState: signedOut });
		const signInPage = hydrating(await anonymous.newPage());
		await signInPage.goto('/sign-in');
		const form = signInPage.locator('form[action*="signIn"]');
		await expect(form).toHaveAttribute('action', /remote=/);
		const file = (await form.getAttribute('action'))!.match(/remote=([^/%]+)(?:\/|%2F)/i)![1];
		const getUser = new URL(`/_app/remote/${file}/getUser`, signInPage.url()).href;

		const asUser = await page.request.get(getUser);
		expect(await asUser.json()).toMatchObject({ type: 'result' });

		// A caller without a session is refused, whichever page the call claims to come from.
		// SvelteKit reports the error in the body; the HTTP status of a remote call stays 200.
		const claims: Record<string, string>[] = [{}, { 'x-sveltekit-pathname': '/sign-in' }];
		for (const headers of claims) {
			const response = await anonymous.request.get(getUser, { headers });
			expect(await response.json()).toEqual({
				type: 'error',
				error: { status: 401, message: 'Sign in to continue.' }
			});
		}
		await anonymous.close();
	});
});

test.describe('signed out', () => {
	test.use({ storageState: signedOut });

	test('sign up, confirm the email, sign out, then sign in again', async ({ page }) => {
		// This test signs out, so it uses an account of its own, not the shared one.
		const account = newAccount('flow');

		try {
			await page.goto('/sign-up');
			await page.getByLabel('Name').fill(account.name);
			await page.getByLabel('Email').fill(account.email);
			await page.getByLabel('Password').fill(account.password);
			await page.getByRole('button', { name: 'Create account' }).click();
			await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();

			// Until the address is confirmed, even the right password is refused.
			await page.goto('/sign-in');
			await page.getByLabel('Email').fill(account.email);
			await page.getByLabel('Password').fill(account.password);
			await page.getByRole('button', { name: 'Sign in' }).click();
			await expect(page.getByText('Confirm your email address before signing in.')).toBeVisible();

			// Following the link in the email confirms the address and signs the person in.
			await page.goto(await linkFromEmail(account.email, 'Confirm your email address'));
			await expect(
				page.getByRole('heading', { level: 1, name: `Ada Tester's workspace` })
			).toBeVisible();

			await page.getByRole('button', { name: 'Account Ada Tester' }).click();
			await page.getByRole('menuitem', { name: 'Sign out' }).click();
			await expect(page).toHaveURL(/\/sign-in$/);

			await page.getByLabel('Email').fill(account.email);
			await page.getByLabel('Password').fill('not-the-password');
			await page.getByRole('button', { name: 'Sign in' }).click();
			await expect(
				page.getByText(
					'Check your email address and password. If you have forgotten the password, set a new one.'
				)
			).toBeVisible();

			await page.getByLabel('Password').fill(account.password);
			await page.getByRole('button', { name: 'Sign in' }).click();
			await expect(
				page.getByRole('heading', { level: 1, name: `Ada Tester's workspace` })
			).toBeVisible();
		} finally {
			await deleteUser(account.email);
		}
	});

	test('signing out forgets what was typed, for whoever uses the tab next', async ({ page }) => {
		// This test signs out, so it uses an account of its own, not the shared one.
		const account = newAccount('forget');
		const accountMenu = () => page.getByRole('button', { name: `Account ${account.name}` });

		try {
			await signUpAndConfirm(page, account);

			// Typed and never sent: a note.
			const notes = page
				.getByRole('navigation', { name: 'Main' })
				.getByRole('link', { name: 'Notes', exact: true });
			await notes.click();
			await page.getByLabel('New note').fill('Not for the next person');

			// Signing out is deliberate: it asks nothing, and goes.
			await accountMenu().click();
			await page.getByRole('menuitem', { name: 'Sign out' }).click();
			await expect(page).toHaveURL(/\/sign-in$/);

			// Someone signs in on the same tab, and moves around the app without reloading it.
			await page.getByLabel('Email').fill(account.email);
			await page.getByLabel('Password').fill(account.password);
			await page.getByRole('button', { name: 'Sign in' }).click();
			await expect(
				page.getByRole('heading', { level: 1, name: `${account.name}'s workspace` })
			).toBeVisible();
			await notes.click();
			await expect(page.getByLabel('New note')).toHaveValue('');
		} finally {
			await deleteUser(account.email);
		}
	});

	test('signing up leaves nothing typed behind, password included', async ({ page }) => {
		const account = newAccount('typed');
		try {
			await page.goto('/sign-up');
			await page.getByLabel('Name').fill(account.name);
			await page.getByLabel('Email').fill(account.email);
			await page.getByLabel('Password').fill(account.password);
			await page.getByRole('button', { name: 'Create account' }).click();
			await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();

			// Back to the form through the app's own links, without reloading the tab.
			await page.getByRole('link', { name: 'Go to sign in' }).click();
			await page.getByRole('link', { name: 'Create one' }).click();
			await expect(page.getByLabel('Name')).toHaveValue('');
			await expect(page.getByLabel('Password')).toHaveValue('');
		} finally {
			await deleteUser(account.email);
		}
	});

	test('signing up with a taken address looks the same and tells its owner', async ({ page }) => {
		const subject = 'You already have an account';
		const before = await countEmails(sharedUser.email, subject);

		await page.goto('/sign-up');
		await page.getByLabel('Name').fill('Someone Else');
		await page.getByLabel('Email').fill(sharedUser.email);
		await page.getByLabel('Password').fill('another-password');
		await page.getByRole('button', { name: 'Create account' }).click();

		// The same page a new address gets, so the form does not reveal who has an account.
		await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();
		await expect.poll(() => countEmails(sharedUser.email, subject)).toBe(before + 1);
	});

	test('signing in returns to the page the visitor asked for', async ({ page }) => {
		await page.goto('/notes?from=link');
		await expect(page).toHaveURL(/\/sign-in\?redirectTo=%2Fnotes%3Ffrom%3Dlink$/);

		await page.getByLabel('Email').fill(sharedUser.email);
		await page.getByLabel('Password').fill(sharedUser.password);
		await page.getByRole('button', { name: 'Sign in' }).click();
		await expect(page).toHaveURL(/\/notes\?from=link$/);
		await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible();
	});

	test('signing in never follows a link to another site', async ({ page }) => {
		for (const target of ['https://evil.example/', '//evil.example/', '/\\evil.example/']) {
			// Leave the app first: a signed-in page that finds its session gone moves to sign-in on its
			// own, and that would race the visit below.
			await page.goto('about:blank');
			await page.context().clearCookies();
			await page.goto(`/sign-in?redirectTo=${encodeURIComponent(target)}`);
			await page.getByLabel('Email').fill(sharedUser.email);
			await page.getByLabel('Password').fill(sharedUser.password);
			await page.getByRole('button', { name: 'Sign in' }).click();
			await expect(page, target).toHaveURL(/^http:\/\/localhost:4173\/$/);
		}
	});

	test('a used or broken confirmation link leads to the sign-in page', async ({ page }) => {
		await page.goto('/verify-email?token=not-a-real-token');
		await expect(page).toHaveURL(/\/sign-in\?notice=link-expired$/);
		await expect(page.getByText('That link has expired or has already been used.')).toBeVisible();
	});

	test('reset a forgotten password', async ({ page }) => {
		const account = newAccount('reset');
		const newPassword = 'a-brand-new-password';

		try {
			await signUpAndConfirm(page, account);
			await page.getByRole('button', { name: 'Account Ada Tester' }).click();
			await page.getByRole('menuitem', { name: 'Sign out' }).click();

			await page.getByRole('link', { name: 'Forgot password?' }).click();
			// The sign-in page has an Email field too, so wait for the new page before typing.
			await expect(page.getByRole('heading', { name: 'Forgot your password?' })).toBeVisible();
			await page.getByLabel('Email').fill(account.email);
			await page.getByRole('button', { name: 'Send the link' }).click();
			await expect(
				page.getByText('If that address has an account, a link is on its way.')
			).toBeVisible();

			await page.goto(await linkFromEmail(account.email, 'Reset your password'));
			await page.getByLabel('New password').fill(newPassword);
			await page.getByRole('button', { name: 'Set password' }).click();
			await expect(page.getByText('Your password has been changed.')).toBeVisible();

			// The old password no longer works; the new one does.
			await page.getByLabel('Email').fill(account.email);
			await page.getByLabel('Password').fill(account.password);
			await page.getByRole('button', { name: 'Sign in' }).click();
			await expect(
				page.getByText(
					'Check your email address and password. If you have forgotten the password, set a new one.'
				)
			).toBeVisible();

			await page.getByLabel('Password').fill(newPassword);
			await page.getByRole('button', { name: 'Sign in' }).click();
			await expect(
				page.getByRole('heading', { level: 1, name: `Ada Tester's workspace` })
			).toBeVisible();
		} finally {
			await deleteUser(account.email);
		}
	});

	test('asking to reset an unknown address looks the same and sends nothing', async ({ page }) => {
		const stranger = `e2e-nobody-${crypto.randomUUID()}@example.com`;

		await page.goto('/forgot-password');
		await page.getByLabel('Email').fill(stranger);
		await page.getByRole('button', { name: 'Send the link' }).click();
		await expect(
			page.getByText('If that address has an account, a link is on its way.')
		).toBeVisible();

		expect(await countEmails(stranger, 'Reset your password')).toBe(0);
	});

	test('a reset link without its code says so before asking for a password', async ({ page }) => {
		await page.goto('/reset-password');
		await expect(page.getByRole('alert')).toHaveText(
			'This link is not complete. Open it again from the email.'
		);
		await expect(page.getByLabel('New password')).toHaveCount(0);
		await page.getByRole('link', { name: 'Ask for a new one' }).click();
		await expect(page).toHaveURL('/forgot-password');
	});

	test('a reset link that is not valid is refused', async ({ page }) => {
		await page.goto('/reset-password?token=not-a-real-token');
		await page.getByLabel('New password').fill('a-brand-new-password');
		await page.getByRole('button', { name: 'Set password' }).click();
		await expect(page.getByText('This link has expired or has already been used.')).toBeVisible();
	});

	test('shows field errors without calling the server', async ({ page }) => {
		await page.goto('/sign-up');
		await page.getByLabel('Email').fill('not-an-email');
		await page.getByLabel('Password').fill('short');
		await page.getByRole('button', { name: 'Create account' }).click();
		// In the form: the one read out to screen readers is in a live region of its own.
		const form = page.locator('form');
		await expect(form.getByText('Enter your name.')).toBeVisible();
		await expect(
			form.getByText('Enter an email address in the form name@example.com.')
		).toBeVisible();
		await expect(form.getByText('Use at least 8 characters.')).toBeVisible();
	});

	test('a program is told to sign in with a 401, a browser is sent to the sign-in page', async ({
		request
	}) => {
		// The guard treats every private route alike, so a page stands in for a private
		// endpoint here: what counts is who is asking.
		for (const accept of ['*/*', 'application/json']) {
			const response = await request.get('/notes', { headers: { accept }, maxRedirects: 0 });
			expect(response.status()).toBe(401);
			expect(await response.json()).toEqual({ status: 401, message: 'Sign in to continue.' });
		}
		const browser = await request.get('/notes', {
			headers: { accept: 'text/html,application/xhtml+xml,*/*;q=0.8' },
			maxRedirects: 0
		});
		expect(browser.status()).toBe(303);
		expect(browser.headers().location).toBe('/sign-in?redirectTo=%2Fnotes');
	});

	test("does not serve Better Auth's own endpoints", async ({ request }) => {
		const signIn = await request.post('/api/auth/sign-in/email', {
			data: { email: 'nobody@example.com', password: 'not-the-password' }
		});
		expect(signIn.status()).toBe(404);
		const session = await request.get('/api/auth/get-session');
		expect(session.status()).toBe(404);
	});

	test('limits sign-in to 5 attempts a minute', async ({ page, extraHTTPHeaders }) => {
		const limited = page.getByText(/Too many attempts\. Try again in \d+ seconds\./);
		const attempt = () =>
			Promise.all([
				page.waitForResponse((response) => response.request().method() === 'POST'),
				page.getByRole('button', { name: 'Sign in' }).click()
			]);

		await page.goto('/sign-in');
		await page.getByLabel('Email').fill('nobody@example.com');
		await page.getByLabel('Password').fill('not-the-password');

		for (let count = 0; count < 5; count++) await attempt();
		await expect(
			page.getByText(
				'Check your email address and password. If you have forgotten the password, set a new one.'
			)
		).toBeVisible();
		await expect(limited).toBeHidden();

		await attempt();
		await expect(limited).toBeVisible();

		// The count is kept in Postgres, so it survives a restart and every server shares it.
		expect(await rateLimitCount(extraHTTPHeaders![CLIENT_ADDRESS_HEADER])).toBeGreaterThanOrEqual(
			5
		);
	});
});

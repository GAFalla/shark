// Opens every story and docs page of the Storybook that `pnpm build-storybook` made, and fails if
// one does not show or its test does not pass. `pnpm test:unit` runs the same stories from the
// source. This is for what only goes wrong once they are built, such as SvelteKit code that expects
// a step Storybook's build does not have (.storybook/remote-functions.ts): the build succeeds, and
// the story is blank.
//
// First it checks that every component says what it is for, where both people and agents see it: on
// its docs page, and in the catalogue Storybook makes for agents.
//
//     pnpm build-storybook && pnpm test:storybook

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, errors as playwrightErrors, type ConsoleMessage, type Page } from 'playwright';

const folder = path.join(import.meta.dirname, '../storybook-static');
// Nothing listens there (see `route` below). Browsers trust localhost as they do https, which a
// story that copies to the clipboard needs.
const origin = 'http://localhost:6007';
const pagesAtOnce = 4;

interface Entry {
	id: string;
	type: 'story' | 'docs';
}
/** A component in the catalogue, whose details are in a file of their own. */
interface Catalogued {
	docgen?: { $ref: string };
}
/** What Storybook says as it shows an entry, with the message of an error. */
type Report = [event: string, message: string];
/** What it says when all went well. */
const finished = ['docsRendered', 'storyFinished'];

if (!existsSync(path.join(folder, 'index.json'))) {
	console.error('There is no built Storybook. Run `pnpm build-storybook` first.');
	process.exit(1);
}
const index = JSON.parse(readFileSync(path.join(folder, 'index.json'), 'utf8')) as {
	entries: Record<string, Entry>;
};
const waiting = Object.values(index.entries);

/** The components with no description or no docs page, and what to do about each. */
function undescribed(): string[] {
	const catalogue = path.join(folder, 'manifests/components.json');
	const { components } = JSON.parse(readFileSync(catalogue, 'utf8')) as {
		components: Record<string, Catalogued>;
	};
	return Object.entries(components).flatMap(([id, { docgen }]) => {
		// A story file about no component in particular, such as the design tokens, has none.
		if (!docgen) return [];
		const [file = ''] = docgen.$ref.split('#');
		const details = JSON.parse(readFileSync(path.join(path.dirname(catalogue), file), 'utf8')) as {
			components: Record<string, { description?: string }>;
		};
		return [
			details.components[id]?.description
				? []
				: `${id}: say what it is for in an \`@component\` comment at the top of its .svelte file`,
			index.entries[`${id}--docs`]
				? []
				: `${id}: give it a docs page, with \`tags: ['autodocs']\` in its story file`
		].flat();
	});
}

const missing = undescribed();
if (missing.length) {
	console.error(`Design rule 4 in AGENTS.md:\n\n  ${missing.join('\n  ')}`);
	process.exit(1);
}
const total = waiting.length;

/** Opens one entry. Returns what is wrong with it, or nothing. */
async function problemWith(page: Page, { id, type }: Entry): Promise<string | undefined> {
	// The browser's own error says more than Storybook's, such as why a story's code did not load.
	const errors: string[] = [];
	const listen = (message: ConsoleMessage) => {
		if (message.type() === 'error') errors.push(message.text());
	};
	page.on('console', listen);
	try {
		await page.goto(`${origin}/iframe.html?id=${id}&viewMode=${type}`);
		const outcome = await page.waitForFunction(
			// A docs page also reports each story on it as finished.
			([last, fine]) =>
				window.reports.find(([event]) => !fine.includes(event)) ??
				window.reports.find(([event]) => event === last),
			[type === 'docs' ? 'docsRendered' : 'storyFinished', finished] as const,
			{ timeout: 60_000 }
		);
		const [event, message] = (await outcome.jsonValue()) as Report;
		if (finished.includes(event)) return undefined;
		return `${event}: ${(message || errors[0] || '').split('\n')[0]}`;
	} catch (caught) {
		if (!(caught instanceof playwrightErrors.TimeoutError)) throw caught;
		return 'did not finish showing within a minute';
	} finally {
		page.off('console', listen);
	}
}

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
// The files come straight from the folder, so no server is needed.
await context.route(`${origin}/**`, (route) => {
	const file = path.join(folder, decodeURIComponent(new URL(route.request().url()).pathname));
	return existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404 });
});
await context.addInitScript(() => {
	window.reports = [];
	const events = [
		'docsRendered',
		'storyFinished',
		'storyMissing',
		'storyErrored',
		'storyThrewException',
		'playFunctionThrewException',
		'unhandledErrorsWhilePlaying'
	];
	// Storybook puts its channel here as it starts.
	let channel: Window['__STORYBOOK_ADDONS_CHANNEL__'];
	Object.defineProperty(window, '__STORYBOOK_ADDONS_CHANNEL__', {
		get: () => channel,
		set(value: NonNullable<typeof channel>) {
			channel = value;
			for (const event of events) {
				value.on(event, (details) => window.reports.push([event, details?.message ?? '']));
			}
		}
	});
});

const problems: string[] = [];
await Promise.all(
	Array.from({ length: pagesAtOnce }, async () => {
		const page = await context.newPage();
		for (let entry = waiting.shift(); entry; entry = waiting.shift()) {
			const problem = await problemWith(page, entry);
			if (problem) problems.push(`${entry.id}: ${problem}`);
		}
	})
);
await browser.close();

if (problems.length) {
	console.error(`${problems.length} of ${total} do not work once built:\n`);
	for (const problem of problems.sort()) console.error(`  ${problem}`);
	process.exit(1);
}
console.log(`All ${total} stories and docs pages work once built.`);

declare global {
	interface Window {
		reports: Report[];
		__STORYBOOK_ADDONS_CHANNEL__?: {
			on(event: string, listener: (details?: { message?: string }) => void): void;
		};
	}
}

import { getLocale } from '#lib/paraglide/runtime.js';

// Dates, times and numbers follow the visitor's language and region. The language is the one the
// words are in (Paraglide's `getLocale()`); the region decides the rest, such as "4 Dec 2026"
// or "Dec 4, 2026", and a 24- or 12-hour clock. It comes from the languages their browser asks
// for, when one is in the same language, such as en-US for English. Otherwise it is the region the
// app's own text is written for.
//
// The server picks it once per request (`regionalLocale`, called in src/hooks.server.ts) and
// writes it into the page's `<html lang>`, which the browser reads back, so both write dates the
// same way. Screen readers use the same attribute to choose an accent.

/** The region each language's text is written for, used when the browser names none. */
const writtenFor: Record<string, string> = { en: 'en-GB' };

/**
 * The language tags in an `Accept-Language` header, most wanted first:
 * `en-US,en;q=0.9,de;q=0.8` gives `['en-US', 'en', 'de']`.
 */
export function preferredLanguages(header: string | null): string[] {
	if (!header) return [];
	return header
		.split(',')
		.map((part, index) => {
			const [tag = '', ...params] = part.trim().split(';');
			const weight = params.find((each) => each.trim().startsWith('q='));
			return { tag: tag.trim(), q: weight ? Number(weight.trim().slice(2)) : 1, index };
		})
		.filter(({ tag, q }) => tag && tag !== '*' && q > 0)
		.sort((a, b) => b.q - a.q || a.index - b.index)
		.map(({ tag }) => tag);
}

function canonical(tag: string) {
	try {
		return Intl.getCanonicalLocales(tag)[0];
	} catch {
		return undefined;
	}
}

const languageOf = (tag: string) => tag.split('-')[0]?.toLowerCase();

/**
 * The tag to format with, for text in `language`: the first of the visitor's languages that is
 * the same language and names a region, else the region the app's text in that language is
 * written for, else the language alone.
 */
export function regionalLocale(language: string, preferred: readonly string[]): string {
	for (const tag of preferred) {
		const found = canonical(tag);
		if (found && languageOf(found) === languageOf(language) && found.includes('-')) return found;
	}
	return writtenFor[language] ?? language;
}

/** What the page says it is written in: the tag the server picked. */
function pageLocale() {
	return typeof document === 'undefined' ? undefined : document.documentElement.lang;
}

let serverLocale: () => string | undefined = () => undefined;

/** For src/hooks.server.ts: where the server finds the tag it picked for the current request. */
export function readServerLocaleFrom(source: () => string | undefined) {
	serverLocale = source;
}

/** The tag to format dates, times and numbers with, such as `en-GB`. */
export function formatLocale(): string {
	const language = getLocale();
	const picked = pageLocale() ?? serverLocale();
	// A tag without a region, such as Storybook's "en", says nothing about how to write a date.
	return picked?.includes('-') && languageOf(picked) === languageOf(language)
		? picked
		: regionalLocale(language, []);
}

/** A date as the visitor's language and region write it, such as "4 Dec 2026". */
export function formatDate(date: Date) {
	return new Intl.DateTimeFormat(formatLocale(), { dateStyle: 'medium' }).format(date);
}

/** A date and time as the visitor's language and region write them, such as "4 Dec 2026, 14:05". */
export function formatDateTime(date: Date) {
	return new Intl.DateTimeFormat(formatLocale(), {
		dateStyle: 'medium',
		timeStyle: 'short'
	}).format(date);
}

/** A list as the visitor's language writes it, such as "Acme, Beta and Gamma". */
export function formatList(items: readonly string[]) {
	return new Intl.ListFormat(getLocale(), { type: 'conjunction' }).format(items);
}

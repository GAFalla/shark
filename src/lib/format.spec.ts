import { afterEach, describe, expect, it } from 'vitest';
import {
	formatDateTime,
	preferredLanguages,
	readServerLocaleFrom,
	regionalLocale
} from './format.ts';

describe('preferredLanguages', () => {
	it('lists the tags most wanted first', () => {
		expect(preferredLanguages('de;q=0.8, en-US, en;q=0.9')).toEqual(['en-US', 'en', 'de']);
	});

	it('leaves out what is refused or any language', () => {
		expect(preferredLanguages('fr;q=0, *;q=0.5, en')).toEqual(['en']);
		expect(preferredLanguages(null)).toEqual([]);
	});
});

describe('regionalLocale', () => {
	it('takes the visitor’s region for the language the text is in', () => {
		expect(regionalLocale('en', ['de-DE', 'en-us', 'en'])).toBe('en-US');
	});

	it('falls back to the region the app’s text is written for', () => {
		expect(regionalLocale('en', ['en', 'de-DE'])).toBe('en-GB');
		expect(regionalLocale('en', [])).toBe('en-GB');
	});

	it('uses the language alone when the app names no region for it', () => {
		expect(regionalLocale('de', ['en-US'])).toBe('de');
	});

	it('skips a tag that is not one', () => {
		expect(regionalLocale('en', ['not a tag', 'en-AU'])).toBe('en-AU');
	});
});

describe('formatDateTime', () => {
	afterEach(() => readServerLocaleFrom(() => undefined));
	const date = new Date(2026, 11, 4, 17, 30);

	it('writes British dates when nothing says otherwise', () => {
		expect(formatDateTime(date)).toBe('4 Dec 2026, 17:30');
	});

	it('writes them as the region the server picked', () => {
		readServerLocaleFrom(() => 'en-US');
		expect(formatDateTime(date)).toBe('Dec 4, 2026, 5:30 PM');
	});
});

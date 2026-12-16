import { describe, expect, it } from 'vitest';
import { weekdayLabels } from './weekday-labels.js';

/** A week of names from Monday, as a calendar gets them. */
function week(locale: string) {
	const format = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
	return Array.from({ length: 7 }, (_, day) => format.format(new Date(Date.UTC(2026, 0, 5 + day))));
}

describe('weekdayLabels', () => {
	it('cuts the names to two letters', () => {
		expect(weekdayLabels(week('en'))).toEqual(['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']);
	});

	it.each(['ar', 'pt'])('keeps the names whole where two letters are not enough (%s)', (locale) => {
		expect(weekdayLabels(week(locale))).toEqual(week(locale));
	});
});

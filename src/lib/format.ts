import { getLocale } from '#lib/paraglide/runtime.js';

/** A date as the visitor's language writes it, such as "4 Dec 2026". */
export function formatDate(date: Date) {
	return new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' }).format(date);
}

/** A date and time as the visitor's language writes them, such as "4 Dec 2026, 14:05". */
export function formatDateTime(date: Date) {
	return new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
		date
	);
}

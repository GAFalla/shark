import { getLocale } from '#lib/paraglide/runtime.js';

/** A date as the visitor's language writes it, such as "4 Dec 2026". */
export function formatDate(date: Date) {
	return new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' }).format(date);
}

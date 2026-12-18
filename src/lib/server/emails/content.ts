import type { Locale } from '#lib/paraglide/runtime.js';

/**
 * What an email says, in parts, so the same words make both its plain-text and its HTML
 * version (`composeEmail`). Each part is a whole sentence or paragraph from messages/: never
 * one built by joining messages.
 */
export type EmailContent = {
	/** The language it is written in. */
	locale: Locale;
	subject: string;
	/** "Hello Ada," */
	greeting: string;
	/** Paragraphs before the button. */
	before: string[];
	/** The one thing the email asks the reader to do. */
	action?: { label: string; url: string };
	/** Paragraphs after it. */
	after?: string[];
};

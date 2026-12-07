import { render } from 'svelte/server';
import type { EmailContent } from './content.ts';
import EmailLayout from './EmailLayout.svelte';

/**
 * An email's plain-text and HTML versions, made from the same content. Both are sent, and the
 * reader's mail app shows the one it prefers. The text version keeps each link on a line of
 * its own, which is also where the end-to-end tests read it from.
 */
export async function composeEmail(content: EmailContent) {
	const { locale } = content;
	const text = [
		content.greeting,
		...content.before,
		...(content.action ? [content.action.url] : []),
		...(content.after ?? [])
	].join('\n\n');

	const { body } = await render(EmailLayout, { props: { content, locale } });
	const html = `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(content.subject)}</title>
</head>
<body style="margin:0;padding:0;">${body}</body>
</html>`;

	return { subject: content.subject, text, html };
}

function escapeHtml(value: string) {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');
}

import { render } from 'svelte/server';
import { m } from '#lib/paraglide/messages.js';
import type { EmailContent } from './content.ts';
import EmailLayout from './EmailLayout.svelte';

/**
 * An email's plain-text and HTML versions, made from the same content. Both are sent, and the
 * reader's mail app shows the one it prefers. In the text version the button's label stands on
 * the line above its link, which keeps a line of its own: the end-to-end tests read it from there.
 */
export async function composeEmail(content: EmailContent) {
	const { locale } = content;
	const text = [
		content.greeting,
		...content.before,
		...(content.action ? [`${content.action.label}\n${content.action.url}`] : []),
		...(content.after ?? []),
		m.email_footer({ app: m.app_name({}, { locale }) }, { locale })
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

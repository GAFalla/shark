import nodemailer from 'nodemailer';
import { EMAIL_FROM, SMTP_URL } from '$app/env/private';
import { composeEmail } from '#lib/server/emails/compose.ts';
import type { EmailContent } from '#lib/server/emails/content.ts';
import { log } from '#lib/server/log.ts';
import { PermanentFailure } from '#lib/server/outbox/index.ts';

// Email goes out over SMTP, which every email provider accepts, so changing provider means
// changing SMTP_URL and nothing here. Locally it goes to the mail catcher in compose.yaml.
// Each email is sent as plain text and as HTML, made from the same content
// (src/lib/server/emails/), and the reader's mail app shows the one it prefers.
const transport = nodemailer.createTransport(SMTP_URL);

export { emails } from '#lib/server/emails/templates.ts';
export type { EmailContent };

/**
 * Sends an email and waits until the mail server has taken it. For event handlers in the
 * outbox, which retry when this throws. A refusal the server says is final (an SMTP 5xx reply,
 * such as an unknown mailbox) throws `PermanentFailure`, so the outbox does not retry it.
 */
export async function deliverEmail(to: string, content: EmailContent) {
	const { subject, text, html } = await composeEmail(content);
	try {
		await transport.sendMail({ from: EMAIL_FROM, to, subject, text, html });
	} catch (caught) {
		const code = (caught as { responseCode?: unknown }).responseCode;
		if (typeof code === 'number' && code >= 500 && code < 600) {
			throw new PermanentFailure(`The mail server refused the email: ${String(caught)}`, {
				cause: caught
			});
		}
		throw caught;
	}
}

/**
 * Sends an email without making the caller wait for it, writing it included. For the emails
 * Better Auth sends from inside a request.
 *
 * Not waiting matters there: if a request took longer whenever an email went out, its duration
 * would reveal whether an address has an account. A failure is logged, since there is nobody
 * left to tell.
 */
export function sendEmail(to: string, content: EmailContent) {
	deliverEmail(to, content).catch((error: unknown) => {
		log.error('Could not send an email', { err: error });
	});
}

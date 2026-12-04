import nodemailer from 'nodemailer';
import { EMAIL_FROM, SMTP_URL } from '$app/env/private';
import { PermanentFailure } from '#lib/server/outbox/index.ts';

// Email goes out over SMTP, which every email provider accepts, so changing provider means
// changing SMTP_URL and nothing here. Locally it goes to the mail catcher in compose.yaml.
const transport = nodemailer.createTransport(SMTP_URL);

export type EmailMessage = { to: string; subject: string; text: string };

/**
 * Sends a plain-text email and waits until the mail server has taken it. For event handlers in
 * the outbox, which retry when this throws. A refusal the server says is final (an SMTP 5xx
 * reply, such as an unknown mailbox) throws `PermanentFailure`, so the outbox does not retry it.
 */
export async function deliverEmail(message: EmailMessage) {
	try {
		await transport.sendMail({ from: EMAIL_FROM, ...message });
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
 * Sends a plain-text email without making the caller wait for it. For the emails Better Auth
 * sends from inside a request.
 *
 * Not waiting matters there: if a request took longer whenever an email went out, its duration
 * would reveal whether an address has an account. A failure is logged, since there is nobody
 * left to tell.
 */
export function sendEmail(message: EmailMessage) {
	deliverEmail(message).catch((error: unknown) => {
		console.error(`Could not send "${message.subject}" to ${message.to}`, error);
	});
}

import nodemailer from 'nodemailer';
import { EMAIL_FROM, SMTP_URL } from '$app/env/private';

// Email goes out over SMTP, which every email provider accepts, so changing provider means
// changing SMTP_URL and nothing here. Locally it goes to the mail catcher in compose.yaml.
const transport = nodemailer.createTransport(SMTP_URL);

/**
 * Sends a plain-text email without making the caller wait for it.
 *
 * Not waiting matters for the emails Better Auth sends: if a request took longer whenever an
 * email went out, its duration would reveal whether an address has an account. A failure is
 * logged, since there is nobody left to tell.
 */
export function sendEmail(message: { to: string; subject: string; text: string }) {
	transport.sendMail({ from: EMAIL_FROM, ...message }).catch((error: unknown) => {
		console.error(`Could not send "${message.subject}" to ${message.to}`, error);
	});
}

/**
 * Thrown by an event handler when trying again cannot help, such as an email address the mail
 * server refuses. The outbox gives up on the delivery at once instead of retrying it.
 */
export class PermanentFailure extends Error {
	override name = 'PermanentFailure';
}

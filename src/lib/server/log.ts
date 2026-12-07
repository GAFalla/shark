import { isSpanContextValid, trace } from '@opentelemetry/api';
import { pino, type DestinationStream, type Logger } from 'pino';
import { dev } from '$app/env';
import { LOG_LEVEL } from '$app/env/private';
import { getRequestEvent } from '$app/server';

// The server's log: one JSON object per line on standard output, which every host collects.
// In `pnpm dev` the same lines are printed readably instead. See "Logging" in AGENTS.md.
//
// Inside a request, every line carries the request's id, so the lines one request wrote can be
// found together; the request's own summary line is written by `handleLogging` in
// src/hooks.server.ts.
//
// Logs are kept and read by more people than the database is, so they hold ids, never what
// people typed: no passwords, tokens, email addresses or names. Fields with those names are
// removed, and anything shaped like an email address is masked in messages and errors, which
// can quote one (an SMTP refusal names the address).

/** What a log line may carry besides its message. An error goes in `err`. */
export type LogDetails = { err?: unknown; [key: string]: unknown };

export type Log = {
	[Level in 'debug' | 'info' | 'warn' | 'error']: (message: string, details?: LogDetails) => void;
};

/** Field names whose values never reach the log, at the top level or one level down. */
const secretFields = [
	'password',
	'currentPassword',
	'newPassword',
	'token',
	'secret',
	'cookie',
	'authorization',
	'email',
	'to'
];

const emailAddress = /[^\s@<>"'(),;:]+@[^\s@<>"'(),;:]+\.[^\s@<>"'(),;:]+/g;

/** Masks email addresses in text. */
export const maskEmails = (text: string) => text.replaceAll(emailAddress, '[email]');

/** The app's logger, writing to `destination`. Tests pass a stream of their own. */
export function makeLogger(level: string, destination?: DestinationStream): Logger {
	return pino(
		{
			level,
			base: undefined,
			timestamp: pino.stdTimeFunctions.isoTime,
			formatters: { level: (label) => ({ level: label }) },
			// When tracing is on, each line names its trace, so a trace and its lines find each other.
			mixin: () => {
				const spanContext = trace.getActiveSpan()?.spanContext();
				return spanContext && isSpanContextValid(spanContext)
					? { traceId: spanContext.traceId }
					: {};
			},
			redact: {
				paths: secretFields.flatMap((field) => [field, `*.${field}`]),
				censor: '[redacted]'
			},
			serializers: {
				err: (value: unknown) => {
					const err = pino.stdSerializers.err(value as Error);
					return {
						...err,
						message: maskEmails(err.message),
						stack: err.stack && maskEmails(err.stack)
					};
				}
			},
			hooks: {
				logMethod(args, method) {
					method.apply(
						this,
						args.map((arg) => (typeof arg === 'string' ? maskEmails(arg) : arg)) as typeof args
					);
				}
			}
		},
		destination
	);
}

// In `pnpm dev`, readable lines. pino-pretty is a dev dependency: a build carries it as a chunk
// of its own that is never loaded.
const prettyStream = dev
	? (await import('pino-pretty')).default({
			sync: true,
			singleLine: true,
			translateTime: 'HH:MM:ss',
			ignore: 'requestId'
		})
	: undefined;

/** The server-wide logger. Within a request, `log` uses the request's child of it instead. */
export const rootLogger = makeLogger(process.env.VITEST ? 'silent' : LOG_LEVEL, prettyStream);

/** The logger for the request being handled, or the server-wide one outside a request. */
function current(): Logger {
	try {
		return getRequestEvent().locals.log ?? rootLogger;
	} catch {
		return rootLogger;
	}
}

/**
 * Writes a line to the log: `log.info('Outbox started')`, `log.error('Could not send an email',
 * { err })`. Messages are in English and say what happened; details are ids and counts.
 */
export const log: Log = {
	debug: (message, details) => current().debug(details ?? {}, message),
	info: (message, details) => current().info(details ?? {}, message),
	warn: (message, details) => current().warn(details ?? {}, message),
	error: (message, details) => current().error(details ?? {}, message)
};

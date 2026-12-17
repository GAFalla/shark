import { log } from '#lib/server/log.ts';
import { notes } from '#lib/server/notes/index.ts';

// Work the server does by itself once an hour, because nobody asks for it: deleting for good what
// can no longer be brought back. Each job is one use case. A job may run on several servers at
// once, and again if one stops halfway, so it must be safe to repeat.
//
// A reaction to something that happened belongs in the outbox instead (src/lib/server/outbox/),
// which retries it until it works. A job here that fails simply runs again at the next hour.

/** The jobs, by the name the log gives them. */
const jobs: Record<string, () => Promise<unknown>> = {
	'notes.clear-deleted': notes.clearDeletedNotes
};

const EVERY_MS = 60 * 60 * 1000;

async function cleanUp() {
	for (const [job, run] of Object.entries(jobs)) {
		try {
			await run();
		} catch (caught) {
			log.error('A clean-up job failed; it runs again in an hour', { job, err: caught });
		}
	}
}

/** The running timer, kept across reloads of this module in `pnpm dev`. */
const running = Symbol.for('shark.clean-up');
const global = globalThis as { [running]?: NodeJS.Timeout };

/** Cleans up now and then every hour. Called once, from `init` in src/hooks.server.ts. */
export function startCleanUp() {
	clearInterval(global[running]);
	void cleanUp();
	// It does not keep the server from stopping.
	global[running] = setInterval(() => void cleanUp(), EVERY_MS).unref();
}

// The server announces this when the host asks it to stop. See src/lib/server/db/index.ts.
process.on('sveltekit:shutdown', () => clearInterval(global[running]));

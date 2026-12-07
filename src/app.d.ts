import type { User, Session } from '#lib/server/auth.ts';
import type { Logger } from 'pino';
import type { Actor } from '#lib/server/shared/actor.ts';

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		interface Locals {
			user?: User;
			session?: Session;
			/** The signed-in user as the use cases see them, in their current workspace. */
			actor?: Actor;
			/** The log for this request: every line carries its id. See src/lib/server/log.ts. */
			log?: Logger;
		}

		interface Error {
			/** For an unexpected error: the code the server logged it under, shown on the error page. */
			reference?: string;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};

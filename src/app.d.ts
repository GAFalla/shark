import type { User, Session } from '#lib/server/auth.ts';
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
		}

		// interface Error {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};

// Who is asking. Every use case takes the actor as its first argument and decides what that
// actor may see or change. Entry points build it from the session (see src/lib/server/access.ts).

/** A signed-in person. */
export type Actor = {
	readonly id: string;
	readonly name: string;
	readonly email: string;
};

declare const adminBrand: unique symbol;

/**
 * An actor who has been checked to be an admin. Only `asAdmin` in src/lib/server/access.ts
 * produces one; never cast to it. Admin-only use cases take an `AdminActor`, so code that holds
 * a plain `Actor` cannot call them: it fails type-check.
 */
export type AdminActor = Actor & { readonly [adminBrand]: true };

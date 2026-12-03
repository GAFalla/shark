import type { Brand } from './brand.ts';
import type { UserId, WorkspaceId } from './ids.ts';

// Who is asking, and in which workspace. Every use case takes the actor as its first argument
// and decides what that actor may see or change. src/hooks.server.ts builds it once per request.

/** A role in a workspace. Owners and admins run it; members use it. */
export type WorkspaceRole = 'owner' | 'admin' | 'member';

/** The workspace an actor is working in, and their role there. */
export type ActorWorkspace = {
	readonly id: WorkspaceId;
	readonly name: string;
	readonly role: WorkspaceRole;
};

/** A signed-in person, working in one of their workspaces. */
export type Actor = {
	readonly id: UserId;
	readonly name: string;
	readonly email: string;
	/** Roles across the whole site, such as "admin" for the people who run the app. */
	readonly siteRoles: readonly string[];
	readonly workspace: ActorWorkspace;
};

/**
 * An actor who has been checked to be a site admin. Only `asAdmin` in src/lib/server/access.ts
 * produces one; never cast to it. Admin-only use cases take an `AdminActor`, so code that holds
 * a plain `Actor` cannot call them: it fails type-check.
 */
export type AdminActor = Brand<Actor, 'AdminActor'>;

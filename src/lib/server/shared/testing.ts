import type { Actor, WorkspaceRole } from './actor.ts';
import type { DomainEvent } from './events.ts';
import type { UserId, WorkspaceId } from './ids.ts';
import type { UnitOfWork } from './unit-of-work.ts';

// Actors and fake ports for use case tests, which need no database.

export const workspaceA = '01a23c2d-0000-7000-8000-00000000000a' as WorkspaceId;
export const workspaceB = '01a23c2d-0000-7000-8000-00000000000b' as WorkspaceId;

/** An actor named `name`, working in `workspace` with `role`. */
export function testActor(
	name: string,
	role: WorkspaceRole = 'member',
	workspace: WorkspaceId = workspaceA
): Actor {
	return {
		id: name.toLowerCase() as UserId,
		name,
		email: `${name.toLowerCase()}@example.com`,
		siteRoles: [],
		workspace: { id: workspace, name: 'Workspace', role }
	};
}

/** A unit of work for use case tests: it runs the work on the fake ports given, with no rollback. */
export function fakeUnitOfWork<Ports>(ports: Ports): UnitOfWork<Ports> {
	return { run: (work) => work(ports) };
}

/** An event recorder that keeps what it is given in `events`. */
export function fakeEventRecorder<Event extends DomainEvent>() {
	const events: Event[] = [];
	return {
		events,
		record: (event: Event) => {
			events.push(event);
			return Promise.resolve();
		}
	};
}

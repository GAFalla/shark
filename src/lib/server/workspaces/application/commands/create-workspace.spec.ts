import { describe, expect, test, vi } from 'vitest';
import { ForbiddenError, ValidationError } from '#lib/server/shared/errors.ts';
import { fakeEventRecorder, fakeUnitOfWork, testActor } from '#lib/server/shared/testing.ts';
import type { WorkspaceEvent } from '../../domain/events.ts';
import { makeCreateWorkspace } from './create-workspace.ts';

const ada = testActor('Ada');
const newId = () => '01a23c2d-109a-74fb-bfeb-512607203180';

function setup(allowed = true) {
	const workspaceRepository = { addWithOwner: vi.fn(() => Promise.resolve()) };
	const currentSession = { setActiveWorkspace: vi.fn(() => Promise.resolve()) };
	const events = fakeEventRecorder<WorkspaceEvent>();
	const createWorkspace = makeCreateWorkspace({
		unitOfWork: fakeUnitOfWork({ workspaceRepository, events }),
		currentSession,
		newId,
		allowed
	});
	return { createWorkspace, workspaceRepository, currentSession, events: events.events };
}

describe('creating a workspace', () => {
	test('makes the actor its owner, records it, and switches them to it', async () => {
		const { createWorkspace, workspaceRepository, currentSession, events } = setup();
		const workspace = await createWorkspace(ada, { name: ' Acme ' });

		expect(workspace).toEqual({ id: newId(), name: 'Acme' });
		expect(workspaceRepository.addWithOwner).toHaveBeenCalledWith(ada.id, workspace);
		expect(events).toEqual([
			{
				type: 'workspaces.workspace_created',
				workspaceId: newId(),
				workspaceName: 'Acme',
				actor: { id: ada.id, name: 'Ada' }
			}
		]);
		expect(currentSession.setActiveWorkspace).toHaveBeenCalledWith(workspace.id);
	});

	test('needs a name', async () => {
		await expect(setup().createWorkspace(ada, { name: ' ' })).rejects.toBeInstanceOf(
			ValidationError
		);
	});

	test('is refused when the app does not let people create workspaces', async () => {
		const { createWorkspace, workspaceRepository } = setup(false);
		await expect(createWorkspace(ada, { name: 'Acme' })).rejects.toBeInstanceOf(ForbiddenError);
		expect(workspaceRepository.addWithOwner).not.toHaveBeenCalled();
	});
});

import { describe, expect, test, vi } from 'vitest';
import { ForbiddenError, ValidationError } from '#lib/server/shared/errors.ts';
import { testActor } from '#lib/server/shared/testing.ts';
import { makeCreateWorkspace } from './create-workspace.ts';

const ada = testActor('Ada');
const newId = () => '01a23c2d-109a-74fb-bfeb-512607203180';

function deps(allowed = true) {
	return {
		workspaceRepository: { addWithOwner: vi.fn(() => Promise.resolve()) },
		currentSession: { setActiveWorkspace: vi.fn(() => Promise.resolve()) },
		newId,
		allowed
	};
}

describe('creating a workspace', () => {
	test('makes the actor its owner and switches them to it', async () => {
		const d = deps();
		const workspace = await makeCreateWorkspace(d)(ada, { name: ' Acme ' });

		expect(workspace).toEqual({ id: newId(), name: 'Acme' });
		expect(d.workspaceRepository.addWithOwner).toHaveBeenCalledWith(ada.id, workspace);
		expect(d.currentSession.setActiveWorkspace).toHaveBeenCalledWith(workspace.id);
	});

	test('needs a name', async () => {
		await expect(makeCreateWorkspace(deps())(ada, { name: ' ' })).rejects.toBeInstanceOf(
			ValidationError
		);
	});

	test('is refused when the app does not let people create workspaces', async () => {
		const d = deps(false);
		await expect(makeCreateWorkspace(d)(ada, { name: 'Acme' })).rejects.toBeInstanceOf(
			ForbiddenError
		);
		expect(d.workspaceRepository.addWithOwner).not.toHaveBeenCalled();
	});
});

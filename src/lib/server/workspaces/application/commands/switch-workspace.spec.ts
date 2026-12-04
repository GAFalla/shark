import { describe, expect, test, vi } from 'vitest';
import { NotFoundError } from '#lib/server/shared/errors.ts';
import { testActor, workspaceB } from '#lib/server/shared/testing.ts';
import { makeSwitchWorkspace } from './switch-workspace.ts';

const ada = testActor('Ada');

function deps(isMember: boolean) {
	return {
		workspaceRepository: { isMember: vi.fn(() => Promise.resolve(isMember)) },
		currentSession: { setActiveWorkspace: vi.fn(() => Promise.resolve()) }
	};
}

describe('switching workspace', () => {
	test('to one the actor belongs to', async () => {
		const d = deps(true);
		await makeSwitchWorkspace(d)(ada, { workspaceId: workspaceB });
		expect(d.workspaceRepository.isMember).toHaveBeenCalledWith(ada.id, workspaceB);
		expect(d.currentSession.setActiveWorkspace).toHaveBeenCalledWith(workspaceB);
	});

	test('to one they do not belong to is not found', async () => {
		const d = deps(false);
		await expect(makeSwitchWorkspace(d)(ada, { workspaceId: workspaceB })).rejects.toBeInstanceOf(
			NotFoundError
		);
		expect(d.currentSession.setActiveWorkspace).not.toHaveBeenCalled();
	});
});

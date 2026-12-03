import { describe, expect, test } from 'vitest';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { workspaceName, workspaceRole } from './workspace.ts';

describe('a workspace role', () => {
	test('is the strongest of the roles stored', () => {
		expect(workspaceRole('member,admin')).toBe('admin');
		expect(workspaceRole('owner')).toBe('owner');
	});

	test('is member for anything the app does not know', () => {
		expect(workspaceRole('auditor')).toBe('member');
	});
});

describe('a workspace name', () => {
	test('is trimmed and cannot be empty', () => {
		expect(workspaceName('  Acme ')).toBe('Acme');
		expect(() => workspaceName('  ')).toThrow(ValidationError);
	});
});

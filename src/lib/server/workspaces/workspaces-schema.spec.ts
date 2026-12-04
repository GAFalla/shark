import * as v from 'valibot';
import { expect, test } from 'vitest';
import { createWorkspaceSchema } from '../../workspaces.schema.ts';
import { WORKSPACE_NAME_MAX_LENGTH } from './domain/workspace.ts';

// The form's schema repeats the domain's limit so it can explain it in the visitor's language.

test("the form's schema allows exactly the names the domain allows", () => {
	const accepts = (name: string) => v.safeParse(createWorkspaceSchema, { name }).success;
	expect(accepts('a'.repeat(WORKSPACE_NAME_MAX_LENGTH))).toBe(true);
	expect(accepts('a'.repeat(WORKSPACE_NAME_MAX_LENGTH + 1))).toBe(false);
	expect(accepts('   ')).toBe(false);
});

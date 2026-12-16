// Kept in a .ts file, not the component's <script module>, so that the linter can see its types.
import { createContext } from 'svelte';
import type { ToggleVariants } from '#lib/components/ui/toggle/index.js';

/** What a toggle group tells its items, so they all look alike. */
export type ToggleGroupContext = Required<ToggleVariants> & {
	spacing: number;
	orientation: 'horizontal' | 'vertical';
};

export const [getToggleGroupContext, setToggleGroupContext] = createContext<ToggleGroupContext>();

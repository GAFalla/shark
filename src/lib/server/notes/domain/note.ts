// The notes feature is the worked example of the architecture: see "Architecture" in AGENTS.md.
// Copy its shape for a new feature (`pnpm make:feature`), then delete it.

/** A short note that belongs to one user. */
export type Note = {
	readonly id: string;
	readonly text: string;
};

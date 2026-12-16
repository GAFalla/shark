/**
 * What a SlowSection needs from its data: a remote query has it all, and a story can make its own
 * (src/stories/fake-query.svelte.ts).
 */
export interface SectionQuery<T> {
	/** Whether it has loaded at least once. */
	readonly ready: boolean;
	/** The data, once `ready`. It stays while it is loaded again, and if that fails. */
	readonly current: T | undefined;
	/** Why the last load failed, until one works. */
	readonly error: App.Error | undefined;
	/** Whether it is loading, the first time or again. */
	readonly loading: boolean;
	refresh(): Promise<void>;
}

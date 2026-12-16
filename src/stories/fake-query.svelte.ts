import type { SectionQuery } from '#lib/components/loading/section-query.ts';

/**
 * Stands in for a remote query in a story, in whichever state the story is about:
 *
 *     const report = new FakeQuery<Report>();   // loading, until the story says otherwise
 *     report.succeed({ … });                    // has its data
 *     report.fail({ status: 500, … });          // failed
 *     void report.refresh();                    // loading again
 *
 * Give it `load` to have it fetch, as a story people can try out does.
 */
export class FakeQuery<T> implements SectionQuery<T> {
	ready = $state(false);
	current = $state.raw<T>();
	error = $state.raw<App.Error>();
	loading = $state(true);
	#settle: PromiseWithResolvers<void> | undefined;
	#load: ((query: FakeQuery<T>) => void) | undefined;

	constructor(load?: (query: FakeQuery<T>) => void) {
		this.#load = load;
	}

	/** Back to loading for the first time. A story's play function can run more than once. */
	reset() {
		this.ready = false;
		this.current = undefined;
		this.error = undefined;
		this.loading = true;
		this.#settle = undefined;
	}

	succeed(value: T) {
		this.ready = true;
		this.current = value;
		this.error = undefined;
		this.loading = false;
		this.#settle?.resolve();
	}

	/** As a remote query does, it keeps the data it had. */
	fail(error: App.Error) {
		this.error = error;
		this.loading = false;
		this.#settle?.reject(new Error(error.message));
	}

	refresh() {
		this.loading = true;
		this.#settle = Promise.withResolvers<void>();
		// Nobody may be waiting for it, which is not an error.
		this.#settle.promise.catch(() => undefined);
		this.#load?.(this);
		return this.#settle.promise;
	}
}

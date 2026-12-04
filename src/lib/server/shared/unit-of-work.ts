/**
 * Runs a command's writes in one transaction. `run` hands `work` the ports it needs, all bound to
 * that transaction: if `work` throws, nothing it wrote is kept, including the events it
 * recorded. A command that writes more than one thing, or records an event, takes one of these.
 *
 * Tests pass a fake that calls `work` with fake ports: `{ run: (work) => work(fakes) }`.
 */
export type UnitOfWork<Ports> = {
	run<Result>(work: (ports: Ports) => Promise<Result>): Promise<Result>;
};

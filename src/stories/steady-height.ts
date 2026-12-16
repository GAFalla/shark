import { tick } from 'svelte';
import { expect } from 'storybook/test';
import type { FakeQuery } from './fake-query.svelte.ts';

/**
 * Loads a slow section's data and checks that the section stays as tall as its skeleton was, so
 * nothing below it moves. Every slow section's story calls it from its play function, with the
 * usual amount of data.
 */
export async function expectSteadyHeight<T>(section: HTMLElement, query: FakeQuery<T>, data: T) {
	// In a grid or a row, what is beside the section can stretch it and hide a difference.
	section.style.alignSelf = 'start';
	query.reset();
	await tick();
	await expect(section.querySelector('[data-slot^="skeleton"]')).not.toBeNull();
	const before = section.getBoundingClientRect().height;

	query.succeed(data);
	await tick();
	await expect(section.querySelector('[data-slot^="skeleton"]')).toBeNull();
	const after = section.getBoundingClientRect().height;
	section.style.alignSelf = '';

	// A fraction of a pixel of rounding is not a jump.
	await expect(
		Math.abs(after - before),
		`The skeleton is ${before}px tall and the content ${after}px`
	).toBeLessThanOrEqual(1);
}

import { describe, expect, it } from 'vitest';
import { safeReturnTo, signInReturningTo } from './return-to';

describe('safeReturnTo', () => {
	it('keeps a path on this app, with its query', () => {
		expect(safeReturnTo('/notes')).toBe('/notes');
		expect(safeReturnTo('/notes?page=2')).toBe('/notes?page=2');
	});

	it('refuses anything that leads to another site', () => {
		for (const value of [
			'https://evil.example',
			'//evil.example',
			'/\\evil.example',
			'\\/evil.example',
			'/\t/evil.example',
			'javascript:alert(1)',
			'evil.example'
		]) {
			expect(safeReturnTo(value), value).toBeUndefined();
		}
	});

	it('refuses a missing or empty value', () => {
		expect(safeReturnTo(undefined)).toBeUndefined();
		expect(safeReturnTo(null)).toBeUndefined();
		expect(safeReturnTo('')).toBeUndefined();
	});
});

describe('signInReturningTo', () => {
	it('carries the page and its query', () => {
		expect(signInReturningTo(new URL('http://app.test/notes?page=2'))).toBe(
			'/sign-in?redirectTo=%2Fnotes%3Fpage%3D2'
		);
	});

	it('leaves the address plain for the home page', () => {
		expect(signInReturningTo(new URL('http://app.test/'))).toBe('/sign-in');
	});
});

import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
	it('keeps a text role next to a text colour', () => {
		expect(cn('text-body', 'text-destructive')).toBe('text-body text-destructive');
	});

	it('lets a role override the raw step of the same kind', () => {
		expect(cn('text-sm', 'text-heading')).toBe('text-heading');
		expect(cn('shadow-xs', 'shadow-raised')).toBe('shadow-raised');
		expect(cn('z-50', 'z-toast')).toBe('z-toast');
		expect(cn('duration-100', 'duration-fast')).toBe('duration-fast');
		expect(cn('p-4', 'p-gutter')).toBe('p-gutter');
		expect(cn('gap-2', 'gap-field')).toBe('gap-field');
	});
});

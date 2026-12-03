import { describe, expect, test } from 'vitest';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { NOTE_TEXT_MAX_LENGTH, noteId, noteText } from './note.ts';

describe('note text', () => {
	test('is trimmed', () => {
		expect(noteText('  Buy milk  ')).toBe('Buy milk');
	});

	test('cannot be empty or only spaces', () => {
		expect(() => noteText('   ')).toThrow(ValidationError);
	});

	test(`can be ${NOTE_TEXT_MAX_LENGTH} characters, not more`, () => {
		expect(noteText('a'.repeat(NOTE_TEXT_MAX_LENGTH))).toHaveLength(NOTE_TEXT_MAX_LENGTH);
		expect(() => noteText('a'.repeat(NOTE_TEXT_MAX_LENGTH + 1))).toThrow(ValidationError);
	});
});

describe('note id', () => {
	test('is a UUID', () => {
		expect(noteId('01a23c2d-109a-74fb-bfeb-512607203180')).toBe(
			'01a23c2d-109a-74fb-bfeb-512607203180'
		);
		expect(() => noteId('42')).toThrow(ValidationError);
	});
});

import { describe, expect, it } from 'vitest';
import { formatRelationshipLabel, normalizeNoteContent, normalizeNoteTitle } from './note-detail';

describe('note-detail utilities', () => {
	it('normalizes title and content for autosave comparisons', () => {
		expect(normalizeNoteTitle('  Hello  ')).toBe('Hello');
		expect(normalizeNoteContent('line1\r\nline2\n')).toBe('line1\nline2\n');
	});

	it('labels follows from this note as comes after', () => {
		expect(formatRelationshipLabel('follows')).toBe('Comes after');
		expect(formatRelationshipLabel('followed_by')).toBe('Followed by');
	});
});

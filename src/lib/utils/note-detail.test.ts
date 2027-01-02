import { describe, expect, it } from 'vitest';
import {
	backlinksWithoutRelationships,
	formatRelationshipLabel,
	normalizeNoteContent,
	normalizeNoteTitle
} from './note-detail';

describe('note-detail utilities', () => {
	it('normalizes title and content for autosave comparisons', () => {
		expect(normalizeNoteTitle('  Hello  ')).toBe('Hello');
		expect(normalizeNoteContent('line1\r\nline2\n')).toBe('line1\nline2\n');
	});

	it('labels follows from this note as comes after', () => {
		expect(formatRelationshipLabel('follows')).toBe('Comes after');
		expect(formatRelationshipLabel('followed_by')).toBe('Followed by');
	});

	it('omits backlinks already shown as relationships in either direction', () => {
		const backlinks = [
			{ source_file_id: 'note-a', raw_target: 'B' },
			{ source_file_id: 'note-c', raw_target: 'B' },
			{ source_file_id: 'note-d', raw_target: 'B' }
		];
		expect(backlinksWithoutRelationships(backlinks, ['note-a', 'note-d', null])).toEqual([
			{ source_file_id: 'note-c', raw_target: 'B' }
		]);
	});
});

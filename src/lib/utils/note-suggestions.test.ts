import { describe, expect, it } from 'vitest';
import { bodyLineOffset, buildBodyEditorRows, splitNoteLines } from './note-suggestions';
import type { SpaceSuggestionRead } from '$lib/types/space';

const edit = (partial: Partial<SpaceSuggestionRead>): SpaceSuggestionRead => ({
	id: 's1',
	file_id: 'f1',
	op: 'replace',
	line: 0,
	expected: 'hello',
	new_text: 'world',
	base_sha256: 'abc',
	created_by: 'agent',
	created_by_name: 'Writer',
	...partial
});

describe('note-suggestions', () => {
	it('builds rows with a replace hunk on the body', () => {
		const rows = buildBodyEditorRows('hello\nthere', [edit({ line: 0 })], 0);
		expect(rows[0]).toMatchObject({ kind: 'hunk_line', lineIndex: 0, proposed: 'world' });
		expect(splitNoteLines('hello\nthere')).toEqual(['hello', 'there']);
	});

	it('offsets suggestion lines past frontmatter', () => {
		const full = '---\ntags: []\n---\nhello';
		expect(bodyLineOffset(full, 'hello')).toBe(3);
		const rows = buildBodyEditorRows('hello', [edit({ line: 3, expected: 'hello' })], 3);
		expect(rows[0]?.kind).toBe('hunk_line');
	});
});

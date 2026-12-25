import { describe, expect, it } from 'vitest';
import {
	applyProposalToContent,
	buildBodyEditorRows,
	isLineEditStale,
	partitionNoteEdits,
	splitNoteLines
} from './note-suggestions';
import type { NoteLineEditRead } from '$lib/types/note-line-edit';

const baseEdit = (partial: Partial<NoteLineEditRead>): NoteLineEditRead => ({
	slot_kind: 'line',
	anchor: 0,
	op: 'replace',
	expected: 'hello',
	new_text: 'world',
	created_at: null,
	updated_at: null,
	...partial
});

describe('note-suggestions', () => {
	it('partitions title vs body edits', () => {
		const edits = [
			baseEdit({ slot_kind: 'title', anchor: -1, expected: 'T' }),
			baseEdit({ anchor: 1 })
		];
		const { title, body } = partitionNoteEdits(edits);
		expect(title?.slot_kind).toBe('title');
		expect(body).toHaveLength(1);
	});

	it('detects stale line edits', () => {
		const edit = baseEdit({ expected: 'a', anchor: 0 });
		expect(isLineEditStale(edit, '', ['a', 'b'])).toBe(false);
		expect(isLineEditStale(edit, '', ['x', 'b'])).toBe(true);
	});

	it('builds rows with replace hunk', () => {
		const edit = baseEdit({ anchor: 1, expected: 'second', new_text: 'SECOND' });
		const rows = buildBodyEditorRows('first\nsecond\nthird', [edit]);
		const hunk = rows.find((r) => r.kind === 'hunk_line');
		expect(hunk && hunk.kind === 'hunk_line' && hunk.lineIndex).toBe(1);
	});

	it('applyProposalToContent replaces a line', () => {
		const edit = baseEdit({ anchor: 1, expected: 'b', new_text: 'B', op: 'replace' });
		expect(applyProposalToContent('a\nb\nc', edit)).toBe('a\nB\nc');
	});

	it('applyProposalToContent deletes a line', () => {
		const edit = baseEdit({ anchor: 1, expected: 'b', new_text: null, op: 'delete' });
		expect(applyProposalToContent('a\nb\nc', edit)).toBe('a\nc');
	});

	it('applyProposalToContent inserts after anchor', () => {
		const edit = baseEdit({
			slot_kind: 'insert_after',
			anchor: 0,
			op: 'insert_after',
			expected: 'a',
			new_text: 'middle'
		});
		expect(applyProposalToContent('a\nc', edit)).toBe('a\nmiddle\nc');
	});

	it('splitNoteLines normalizes CRLF', () => {
		expect(splitNoteLines('a\r\nb')).toEqual(['a', 'b']);
	});
});

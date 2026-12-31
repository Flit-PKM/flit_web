import { describe, expect, it } from 'vitest';
import {
	applyProposalToContent,
	buildBodyEditorRows,
	isLineEditStale,
	partitionNoteEdits,
	reanchorPendingEditsAfterAccept,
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

	it('splitNoteLines matches empty content to no lines', () => {
		expect(splitNoteLines('')).toEqual([]);
	});

	it('insert_after at start is not stale when expected is empty', () => {
		const edit = baseEdit({
			slot_kind: 'insert_after',
			anchor: -1,
			op: 'insert_after',
			expected: '',
			new_text: 'new'
		});
		expect(isLineEditStale(edit, '', [])).toBe(false);
	});

	it('marks stale when line expected does not match accepted body', () => {
		const edit = baseEdit({ anchor: 42, expected: 'old', op: 'replace' });
		const lines = Array.from({ length: 43 }, (_, i) => (i === 42 ? 'new' : `line${i}`));
		expect(isLineEditStale(edit, '', lines)).toBe(true);
	});

	it('reanchors later insert_after when an earlier insert is accepted', () => {
		const accepted = baseEdit({
			slot_kind: 'insert_after',
			anchor: 0,
			op: 'insert_after',
			expected: 'line0',
			new_text: 'inserted'
		});
		const later = baseEdit({
			slot_kind: 'insert_after',
			anchor: 1,
			op: 'insert_after',
			expected: 'line1',
			new_text: 'second'
		});
		const pending = reanchorPendingEditsAfterAccept([accepted], [accepted, later]);
		expect(pending).toHaveLength(1);
		expect(pending[0]?.anchor).toBe(2);
		expect(pending[0]?.expected).toBe('line1');
	});

	it('second insert not stale on accepted body after first insert accept', () => {
		const accepted = baseEdit({
			slot_kind: 'insert_after',
			anchor: 0,
			op: 'insert_after',
			expected: 'line0',
			new_text: 'inserted'
		});
		const later = baseEdit({
			slot_kind: 'insert_after',
			anchor: 1,
			op: 'insert_after',
			expected: 'line1',
			new_text: 'second'
		});
		const content = applyProposalToContent('line0\nline1\nline2', accepted);
		const pending = reanchorPendingEditsAfterAccept([accepted], [accepted, later]);
		const lines = splitNoteLines(content);
		expect(isLineEditStale(pending[0]!, '', lines)).toBe(false);
	});
});

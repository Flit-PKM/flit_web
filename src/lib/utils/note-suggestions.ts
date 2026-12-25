import type { NoteLineEditRead } from '$lib/types/note-line-edit';

export function splitNoteLines(content: string): string[] {
	return content.replace(/\r\n/g, '\n').split('\n');
}

export function joinNoteLines(lines: string[]): string {
	return lines.join('\n');
}

export function proposalKey(edit: Pick<NoteLineEditRead, 'slot_kind' | 'anchor'>): string {
	return `${edit.slot_kind}:${edit.anchor}`;
}

export function partitionNoteEdits(edits: NoteLineEditRead[]): {
	title: NoteLineEditRead | null;
	body: NoteLineEditRead[];
} {
	let title: NoteLineEditRead | null = null;
	const body: NoteLineEditRead[] = [];
	for (const edit of edits) {
		if (edit.slot_kind === 'title') {
			title = edit;
		} else {
			body.push(edit);
		}
	}
	return { title, body };
}

export function isLineEditStale(
	edit: NoteLineEditRead,
	acceptedTitle: string,
	acceptedLines: string[]
): boolean {
	if (edit.slot_kind === 'title') {
		return edit.expected !== acceptedTitle;
	}
	if (edit.slot_kind === 'line') {
		const line = acceptedLines[edit.anchor] ?? '';
		return edit.expected !== line;
	}
	// insert_after: expected matches the anchor line (or empty doc edge cases).
	if (edit.anchor === -1) {
		return edit.expected !== (acceptedLines[0] ?? '');
	}
	const anchorLine = acceptedLines[edit.anchor] ?? '';
	return edit.expected !== anchorLine;
}

export type BodyEditorRow =
	| { kind: 'line'; lineIndex: number; text: string }
	| {
			kind: 'hunk_line';
			lineIndex: number;
			accepted: string;
			proposed: string;
			edit: NoteLineEditRead;
			stale: boolean;
	  }
	| {
			kind: 'hunk_insert';
			afterLine: number;
			proposed: string;
			edit: NoteLineEditRead;
			stale: boolean;
	  };

/**
 * Interleave body lines and proposal hunks using accepted markdown as anchors.
 */
export function buildBodyEditorRows(
	acceptedContent: string,
	edits: NoteLineEditRead[]
): BodyEditorRow[] {
	const lines = splitNoteLines(acceptedContent);
	const lineByAnchor = new Map<number, NoteLineEditRead>();
	const insertAfter = new Map<number, NoteLineEditRead[]>();

	for (const edit of edits) {
		if (edit.slot_kind === 'line') {
			lineByAnchor.set(edit.anchor, edit);
		} else if (edit.slot_kind === 'insert_after') {
			const bucket = insertAfter.get(edit.anchor) ?? [];
			bucket.push(edit);
			insertAfter.set(edit.anchor, bucket);
		}
	}

	const rows: BodyEditorRow[] = [];

	function pushInserts(anchor: number) {
		for (const ins of insertAfter.get(anchor) ?? []) {
			rows.push({
				kind: 'hunk_insert',
				afterLine: anchor,
				proposed: ins.new_text ?? '',
				edit: ins,
				stale: isLineEditStale(ins, '', lines)
			});
		}
	}

	pushInserts(-1);

	for (let i = 0; i < lines.length; i++) {
		const lineEdit = lineByAnchor.get(i);
		if (lineEdit) {
			rows.push({
				kind: 'hunk_line',
				lineIndex: i,
				accepted: lines[i] ?? '',
				proposed: lineEdit.new_text ?? '',
				edit: lineEdit,
				stale: isLineEditStale(lineEdit, '', lines)
			});
		} else {
			rows.push({ kind: 'line', lineIndex: i, text: lines[i] ?? '' });
		}
		pushInserts(i);
	}

	return rows;
}

/** Rebuild markdown from editable line state (pending inserts are not included). */
export function markdownFromLineMap(lines: string[], maxIndex: number): string {
	const out: string[] = [];
	for (let i = 0; i <= maxIndex; i++) {
		out.push(lines[i] ?? '');
	}
	while (out.length > 0 && out[out.length - 1] === '' && out.length > 1) {
		out.pop();
	}
	return joinNoteLines(out);
}

/**
 * Apply one accepted proposal to content (for accept-then-override or local preview).
 */
export function applyProposalToContent(
	content: string,
	edit: NoteLineEditRead,
	proposedOverride?: string
): string {
	const lines = splitNoteLines(content);
	const text = proposedOverride !== undefined ? proposedOverride : (edit.new_text ?? '');

	if (edit.slot_kind === 'title') {
		return content;
	}

	if (edit.slot_kind === 'line') {
		if (edit.op === 'delete') {
			lines.splice(edit.anchor, 1);
		} else if (edit.op === 'replace') {
			lines[edit.anchor] = text;
		}
		return joinNoteLines(lines);
	}

	if (edit.slot_kind === 'insert_after') {
		const insertAt = edit.anchor + 1;
		lines.splice(insertAt, 0, text);
		return joinNoteLines(lines);
	}

	return content;
}

export function hunkLabel(edit: NoteLineEditRead): string {
	if (edit.slot_kind === 'title') return 'Suggested title';
	if (edit.slot_kind === 'insert_after') {
		return edit.anchor === -1 ? 'New opening line' : `New line after line ${edit.anchor + 1}`;
	}
	if (edit.op === 'delete') return `Remove line ${edit.anchor + 1}`;
	return `Change line ${edit.anchor + 1}`;
}

import type { NoteLineEditRead } from '$lib/types/note-line-edit';

/** Match Flit Core `split_lines` (empty content → no lines). */
export function splitNoteLines(content: string): string[] {
	const normalized = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
	if (normalized === '') {
		return [];
	}
	return normalized.split('\n');
}

export function joinNoteLines(lines: string[]): string {
	return lines.join('\n');
}

export function proposalKey(edit: Pick<NoteLineEditRead, 'slot_kind' | 'anchor'>): string {
	return `${edit.slot_kind}:${edit.anchor}`;
}

const TITLE_ANCHOR = -1;

/** Match Core `service.note_line_edit._shift_pending_anchor_after_accept`. */
export function shiftPendingAnchorAfterAccept(
	accepted: Pick<NoteLineEditRead, 'slot_kind' | 'anchor' | 'op'>,
	pendingSlotKind: NoteLineEditRead['slot_kind'],
	pendingAnchor: number
): number | null {
	if (accepted.slot_kind === 'title') {
		return pendingAnchor;
	}

	const acceptedAnchor = accepted.anchor;

	if (accepted.slot_kind === 'insert_after') {
		if (pendingSlotKind === 'title') {
			return pendingAnchor;
		}
		if (acceptedAnchor === TITLE_ANCHOR) {
			return pendingAnchor + 1;
		}
		if (pendingSlotKind === 'line') {
			return pendingAnchor > acceptedAnchor ? pendingAnchor + 1 : pendingAnchor;
		}
		if (pendingAnchor > acceptedAnchor) {
			return pendingAnchor + 1;
		}
		return pendingAnchor;
	}

	if (accepted.slot_kind === 'line') {
		if (accepted.op === 'delete') {
			if (pendingSlotKind === 'title') {
				return pendingAnchor;
			}
			if (pendingAnchor === acceptedAnchor) {
				return null;
			}
			if (pendingAnchor > acceptedAnchor) {
				return pendingAnchor - 1;
			}
			return pendingAnchor;
		}
		if (accepted.op === 'replace') {
			return pendingAnchor;
		}
	}

	return pendingAnchor;
}

/** Re-anchor surviving proposals after one accept (until GET /edits returns). */
export function reanchorPendingEditsAfterAccept(
	acceptedEdits: NoteLineEditRead[],
	pending: NoteLineEditRead[]
): NoteLineEditRead[] {
	const acceptedKeys = new Set(acceptedEdits.map((e) => proposalKey(e)));
	const remaining = pending.filter((edit) => !acceptedKeys.has(proposalKey(edit)));
	const kept: NoteLineEditRead[] = [];

	for (const edit of remaining) {
		let anchor = edit.anchor;
		let drop = false;
		for (const accepted of acceptedEdits) {
			const shifted = shiftPendingAnchorAfterAccept(accepted, edit.slot_kind, anchor);
			if (shifted === null) {
				drop = true;
				break;
			}
			anchor = shifted;
		}
		if (!drop) {
			kept.push(anchor === edit.anchor ? edit : { ...edit, anchor });
		}
	}

	return kept;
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
	if (edit.slot_kind === 'insert_after') {
		if (edit.anchor === -1) {
			return edit.expected !== '';
		}
		const anchorLine = acceptedLines[edit.anchor] ?? '';
		return edit.expected !== anchorLine;
	}
	return false;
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

import type { VaultSuggestionRead } from '$lib/types/vault';

/** Match Flit Core `split_lines` (empty content → no lines). */
export function splitNoteLines(content: string): string[] {
	const normalized = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
	if (normalized === '') return [];
	return normalized.split('\n');
}

export function joinNoteLines(lines: string[]): string {
	return lines.join('\n');
}

export function bodyLineOffset(fullContent: string, body: string): number {
	if (!fullContent.endsWith(body) && body !== '') {
		const idx = fullContent.lastIndexOf(body);
		if (idx <= 0) return 0;
		return splitNoteLines(fullContent.slice(0, idx)).length;
	}
	if (body === fullContent) return 0;
	const prefix = fullContent.slice(0, fullContent.length - body.length);
	if (!prefix) return 0;
	return splitNoteLines(prefix.replace(/\n$/, '')).length;
}

export type BodyEditorRow =
	| { kind: 'line'; lineIndex: number; text: string }
	| {
			kind: 'hunk_line';
			lineIndex: number;
			accepted: string;
			proposed: string;
			edit: VaultSuggestionRead;
	  }
	| {
			kind: 'hunk_insert';
			afterLine: number;
			proposed: string;
			edit: VaultSuggestionRead;
	  };

export function buildBodyEditorRows(
	body: string,
	edits: VaultSuggestionRead[],
	lineOffset: number
): BodyEditorRow[] {
	const lines = splitNoteLines(body);
	const lineByAnchor = new Map<number, VaultSuggestionRead>();
	const insertAfter = new Map<number, VaultSuggestionRead[]>();

	for (const edit of edits) {
		const local = edit.line - lineOffset;
		if (edit.op === 'insert_after') {
			if (edit.line === -1 && lineOffset === 0) {
				const bucket = insertAfter.get(-1) ?? [];
				bucket.push(edit);
				insertAfter.set(-1, bucket);
			} else if (local >= -1) {
				const bucket = insertAfter.get(local) ?? [];
				bucket.push(edit);
				insertAfter.set(local, bucket);
			}
		} else if (local >= 0) {
			lineByAnchor.set(local, edit);
		}
	}

	const rows: BodyEditorRow[] = [];

	function pushInserts(anchor: number) {
		for (const ins of insertAfter.get(anchor) ?? []) {
			rows.push({
				kind: 'hunk_insert',
				afterLine: anchor,
				proposed: ins.new_text ?? '',
				edit: ins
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
				edit: lineEdit
			});
		} else {
			rows.push({ kind: 'line', lineIndex: i, text: lines[i] ?? '' });
		}
		pushInserts(i);
	}

	return rows;
}

export function hunkLabel(edit: VaultSuggestionRead): string {
	if (edit.op === 'insert_after') {
		return edit.line === -1 ? 'New opening line' : `New line after line ${edit.line + 1}`;
	}
	if (edit.op === 'delete') return `Remove line ${edit.line + 1}`;
	return `Change line ${edit.line + 1}`;
}

import type { RelationshipType } from '$lib/types/space';

export function normalizeNoteTitle(value: string): string {
	return value.trim();
}

/** CRLF only — do not trim; Core `split_lines` keeps trailing newlines as an extra line. */
export function normalizeNoteContent(value: string): string {
	return value.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

export function formatRelationshipType(type: string): string {
	return type
		.replace(/_/g, ' ')
		.toLowerCase()
		.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatRelationshipLabel(relType: string): string {
	if (relType === 'follows') return 'Comes after';
	if (relType === 'followed_by') return 'Followed by';
	if (relType === 'contradicted_by') return 'Contradicted by';
	if (relType === 'supported_by') return 'Supported by';
	if (relType === 'referenced_by') return 'Referenced by';
	return formatRelationshipType(relType);
}

/** Drop backlinks whose source note is already listed as a relationship, and keep one entry per source. */
export function backlinksWithoutRelationships<T extends { source_file_id: string }>(
	backlinks: readonly T[],
	relationshipFileIds: Iterable<string | null | undefined>
): T[] {
	const seen = new Set<string>();
	for (const id of relationshipFileIds) {
		if (id) seen.add(id);
	}
	const remaining: T[] = [];
	for (const link of backlinks) {
		if (!link.source_file_id || seen.has(link.source_file_id)) continue;
		seen.add(link.source_file_id);
		remaining.push(link);
	}
	return remaining;
}

/** Append remaining body backlinks as non-editable related rows, without repeating a related note. */
export function mergeBacklinksAsRelated<
	Row extends { relType: string; fileId: string | null },
	Link extends { source_file_id: string }
>(rows: readonly Row[], backlinks: readonly Link[], toRelatedRow: (link: Link) => Row): Row[] {
	const extras = backlinksWithoutRelationships(
		backlinks,
		rows.map((row) => row.fileId)
	).map(toRelatedRow);
	const seenRelated = new Set<string>();
	const merged: Row[] = [];
	for (const row of [...rows, ...extras]) {
		if (row.relType === 'related' && row.fileId) {
			if (seenRelated.has(row.fileId)) continue;
			seenRelated.add(row.fileId);
		}
		merged.push(row);
	}
	return merged;
}

export function formatNoteDate(iso: string): string {
	if (!iso) return '';
	try {
		return new Date(iso).toLocaleString();
	} catch {
		return iso;
	}
}

export type { RelationshipType };

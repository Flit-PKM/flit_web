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

/** Drop backlinks whose source note is already listed as a relationship. */
export function backlinksWithoutRelationships<T extends { source_file_id: string }>(
	backlinks: readonly T[],
	relationshipFileIds: Iterable<string | null | undefined>
): T[] {
	const related = new Set<string>();
	for (const id of relationshipFileIds) {
		if (id) related.add(id);
	}
	return backlinks.filter((link) => !related.has(link.source_file_id));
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

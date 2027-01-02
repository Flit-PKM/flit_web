import type { SpaceFileListItem } from '$lib/types/space';

/** Keep listed notes that search returned, in search-hit order, so cards still have pin/colour/updated_at. */
export function notesMatchingSearchHits(
	listed: readonly SpaceFileListItem[],
	hits: readonly { file_id: string }[]
): SpaceFileListItem[] {
	const byId = new Map(listed.map((note) => [note.id, note]));
	const next: SpaceFileListItem[] = [];
	const seen = new Set<string>();
	for (const hit of hits) {
		const note = byId.get(hit.file_id);
		if (!note || seen.has(note.id)) continue;
		seen.add(note.id);
		next.push(note);
	}
	return next;
}

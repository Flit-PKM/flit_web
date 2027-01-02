import type { SpaceFileListItem } from '$lib/types/space';

/** Keep listed notes that search returned, in list order, so cards still have pin/colour/updated_at. */
export function notesMatchingSearchHits(
	listed: readonly SpaceFileListItem[],
	hits: readonly { file_id: string }[]
): SpaceFileListItem[] {
	const ids = new Set(hits.map((hit) => hit.file_id));
	return listed.filter((note) => ids.has(note.id));
}

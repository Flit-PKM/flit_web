import { describe, expect, it } from 'vitest';
import type { SpaceFileListItem } from '$lib/types/space';
import { notesMatchingSearchHits } from './note-list';

function note(id: string): SpaceFileListItem {
	return {
		id,
		space_id: 'space',
		path: `${id}.md`,
		content_sha256: 'sha',
		rev: 1,
		byte_size: 1,
		pinned: false,
		color: null,
		updated_at: '2027-01-01T00:00:00Z',
		tags: []
	};
}

describe('notesMatchingSearchHits', () => {
	it('keeps listed notes that search returned, including card fields', () => {
		const listed = [note('a'), note('b'), note('c')];
		expect(notesMatchingSearchHits(listed, [{ file_id: 'c' }, { file_id: 'a' }])).toEqual([
			listed[0],
			listed[2]
		]);
	});
});

import { describe, expect, it } from 'vitest';
import { pathForTitle, stemOf, uniqueNotePath, wikiLinkTarget } from './space-path';

describe('space-path', () => {
	it('uses the filename stem as the title', () => {
		expect(stemOf('folder/My Note.md')).toBe('My Note');
		expect(pathForTitle('My Note', 'folder')).toBe('folder/My Note.md');
	});

	it('picks a free path when the default title is taken', () => {
		expect(uniqueNotePath('New note', ['New note.md'])).toBe('New note 2.md');
	});

	it('uses a path when the stem is not unique', () => {
		expect(wikiLinkTarget('a/Note.md', [{ path: 'a/Note.md' }, { path: 'b/Note.md' }])).toBe(
			'a/Note'
		);
	});
});

import { describe, expect, it } from 'vitest';
import {
	joinNote,
	noteRelationships,
	noteTags,
	setFrontmatterList,
	splitNote,
	wikiTarget
} from './frontmatter';

const SAMPLE = `---
tags:
  - alpha
related: ["[[Other]]"]
custom: keep-me
---
Hello body
`;

describe('frontmatter', () => {
	it('splits prefix and body without dropping unknown keys', () => {
		const split = splitNote(SAMPLE);
		expect(split.body).toBe('Hello body\n');
		expect(split.prefix).toContain('custom: keep-me');
		expect(joinNote(split.prefix, 'Changed\n')).toContain('custom: keep-me');
		expect(joinNote(split.prefix, 'Changed\n')).toContain('Changed\n');
	});

	it('reads tags and relationship wikilinks', () => {
		expect(noteTags(SAMPLE)).toEqual(['alpha']);
		expect(noteRelationships(SAMPLE).related).toEqual(['[[Other]]']);
		expect(wikiTarget('[[Other|Alias]]')).toBe('Other');
	});

	it('rewrites only the targeted list key', () => {
		const next = setFrontmatterList(SAMPLE, 'tags', ['beta']);
		expect(noteTags(next)).toEqual(['beta']);
		expect(next).toContain('custom: keep-me');
		expect(splitNote(next).body).toBe('Hello body\n');
	});
});

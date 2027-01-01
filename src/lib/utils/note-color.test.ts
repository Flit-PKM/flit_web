import { describe, expect, it } from 'vitest';
import { DEFAULT_NOTE_HUE, normalizeNoteHue, noteColorOklchCss } from './note-color';

describe('note-color utilities', () => {
	it('accepts hues 0-359 and rejects everything else', () => {
		expect(normalizeNoteHue(0)).toBe(0);
		expect(normalizeNoteHue(359)).toBe(359);
		expect(normalizeNoteHue(null)).toBeNull();
		expect(normalizeNoteHue(360)).toBeNull();
		expect(normalizeNoteHue(-1)).toBeNull();
	});

	it('builds an oklch swatch from hue', () => {
		expect(noteColorOklchCss(DEFAULT_NOTE_HUE)).toContain('240');
	});
});

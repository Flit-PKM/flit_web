/** Note colour is a DB-only hue 0–359. Null means no colour. */

export const NOTE_COLOR_LIGHTNESS = 0.7;
export const NOTE_COLOR_CHROMA = 0.5;
export const DEFAULT_NOTE_HUE = 240;

export function normalizeNoteHue(raw: number | null | undefined): number | null {
	if (raw == null || !Number.isInteger(raw) || raw < 0 || raw > 359) return null;
	return raw;
}

export function noteColorOklchCss(hue: number): string {
	const h = ((hue % 360) + 360) % 360;
	return `oklch(${NOTE_COLOR_LIGHTNESS} ${NOTE_COLOR_CHROMA} ${h})`;
}

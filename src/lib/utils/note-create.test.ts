/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { isDefaultNewNote, markNoteAsDraft, clearDraftNote, isDraftNote } from './note-create';
import { DEFAULT_NEW_NOTE_TITLE, DEFAULT_NEW_NOTE_CONTENT } from '$lib/constants/notes';

vi.mock('$app/environment', () => ({ browser: true }));

describe('note-create', () => {
	beforeEach(() => {
		sessionStorage.clear();
	});

	it('isDefaultNewNote detects unchanged defaults', () => {
		expect(isDefaultNewNote(DEFAULT_NEW_NOTE_TITLE, DEFAULT_NEW_NOTE_CONTENT)).toBe(true);
		expect(isDefaultNewNote('My title', DEFAULT_NEW_NOTE_CONTENT)).toBe(false);
	});

	it('tracks draft ids in sessionStorage', () => {
		markNoteAsDraft('01NOTE');
		expect(isDraftNote('01NOTE')).toBe(true);
		clearDraftNote('01NOTE');
		expect(isDraftNote('01NOTE')).toBe(false);
	});
});

import { browser } from '$app/environment';
import type { ApiClient } from '$lib/api/client';
import { DEFAULT_NEW_NOTE_CONTENT, DEFAULT_NEW_NOTE_TITLE } from '$lib/constants/notes';
import { normalizeNoteContent, normalizeNoteTitle } from '$lib/utils/note-detail';
import { uniqueNotePath } from '$lib/utils/vault-path';
import type { VaultFileRead } from '$lib/types/vault';

const DRAFT_NOTE_IDS_KEY = 'flit-draft-note-ids';

export function isDefaultNewNote(title: string, content: string): boolean {
	return (
		normalizeNoteTitle(title) === normalizeNoteTitle(DEFAULT_NEW_NOTE_TITLE) &&
		normalizeNoteContent(content) === normalizeNoteContent(DEFAULT_NEW_NOTE_CONTENT)
	);
}

function readDraftIds(): string[] {
	if (!browser) return [];
	try {
		const raw = sessionStorage.getItem(DRAFT_NOTE_IDS_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw) as unknown;
		if (!Array.isArray(parsed)) return [];
		return parsed.filter((id): id is string => typeof id === 'string' && id.length > 0);
	} catch {
		return [];
	}
}

function writeDraftIds(ids: string[]): void {
	if (!browser) return;
	if (ids.length === 0) sessionStorage.removeItem(DRAFT_NOTE_IDS_KEY);
	else sessionStorage.setItem(DRAFT_NOTE_IDS_KEY, JSON.stringify(ids));
}

export function markNoteAsDraft(noteId: string): void {
	if (!browser) return;
	const ids = readDraftIds();
	if (!ids.includes(noteId)) writeDraftIds([...ids, noteId]);
}

export function clearDraftNote(noteId: string): void {
	if (!browser) return;
	writeDraftIds(readDraftIds().filter((id) => id !== noteId));
}

export function isDraftNote(noteId: string): boolean {
	return readDraftIds().includes(noteId);
}

export type CreateNoteNavigateResult =
	| { success: true; note: VaultFileRead }
	| { success: false; error: string; createdNoteId?: string };

export async function createNoteAndNavigate(params: {
	apiClient: ApiClient;
	goto: (url: string) => Promise<void>;
	resolve: (path: `/${string}`) => string;
	vaultId?: string;
	appendFromNoteId?: string;
}): Promise<CreateNoteNavigateResult> {
	const { apiClient, goto, resolve, vaultId, appendFromNoteId } = params;
	let created: VaultFileRead;
	try {
		const existing = await apiClient.listFiles(vaultId ? { vault_id: vaultId } : {});
		const path = uniqueNotePath(
			DEFAULT_NEW_NOTE_TITLE,
			existing.map((file) => file.path)
		);
		created = appendFromNoteId
			? await apiClient.appendFile(appendFromNoteId, path, DEFAULT_NEW_NOTE_CONTENT)
			: await apiClient.createFile(path, DEFAULT_NEW_NOTE_CONTENT, vaultId);
	} catch (err) {
		const message = err instanceof Error ? err.message : 'Failed to create note.';
		return { success: false, error: message };
	}

	markNoteAsDraft(created.id);
	try {
		await goto(resolve(`/notes/${created.id}` as `/${string}`));
		return { success: true, note: created };
	} catch (err) {
		const message =
			err instanceof Error
				? err.message
				: 'Note created but navigation failed. Open or delete the draft.';
		return { success: false, error: message, createdNoteId: created.id };
	}
}

export async function cleanupDraftNoteIfUnused(
	apiClient: ApiClient,
	noteId: string,
	title: string,
	content: string
): Promise<void> {
	if (!isDraftNote(noteId)) return;
	if (!isDefaultNewNote(title, content)) {
		clearDraftNote(noteId);
		return;
	}
	try {
		await apiClient.deleteFile(noteId);
	} catch {
		return;
	}
	clearDraftNote(noteId);
}

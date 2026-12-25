/** Pending line-edit proposal from GET /notes/{note_id}/edits (OpenAPI: NoteLineEditRead). */

export type NoteLineEditSlotKind = 'title' | 'line' | 'insert_after';

export type NoteLineEditOp = 'replace' | 'delete' | 'insert_after';

export interface NoteLineEditRead {
	slot_kind: NoteLineEditSlotKind;
	anchor: number;
	op: NoteLineEditOp;
	expected: string;
	new_text: string | null;
	created_at: string | null;
	updated_at: string | null;
}

/** POST /notes/{note_id}/edits/review (OpenAPI: NoteLineEditReview). */
export interface NoteLineEditReview {
	action: 'list' | 'accept' | 'reject';
	slot_kind?: NoteLineEditSlotKind | null;
	anchor?: number | null;
}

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

/** POST /notes/{note_id}/edits/review accept/reject (NoteLineEditReviewResultResponse). */
export interface NoteLineEditReviewResult {
	id: number;
	version: number;
	title: string;
	content: string;
	pending_count: number;
	/** Remaining proposals (same order as GET /notes/{id}/edits). */
	line_edits: NoteLineEditRead[];
}

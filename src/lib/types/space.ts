/** Space API types aligned with flit_core `/api/v1` schemas. */

export interface SpaceRead {
	id: string;
	name: string;
	last_seq: number;
	created_at: string;
}

export interface SpaceFileListItem {
	id: string;
	space_id: string;
	path: string;
	content_sha256: string;
	rev: number;
	byte_size: number;
	pinned: boolean;
	color: number | null;
	updated_at: string;
	tags: string[];
}

export interface SpaceFileRead extends SpaceFileListItem {
	content: string;
}

export interface SpaceFilePatch {
	path?: string;
	pinned?: boolean;
	color?: number | null;
}

export interface SpaceTagCount {
	tag: string;
	count: number;
}

export interface SpaceLinkRead {
	link_kind: string;
	raw_target: string;
	target_file_id: string | null;
	subpath: string | null;
	alias: string | null;
	origin: string;
	source_file_id: string;
}

export interface SpaceRelationshipRead {
	id: string;
	rel_type: string;
	source_file_id: string | null;
	target_file_id: string | null;
	raw_target: string;
}

export interface SpaceLinksRead {
	outgoing: SpaceLinkRead[];
	backlinks: SpaceLinkRead[];
	relationships: SpaceRelationshipRead[];
	inverse_relationships: SpaceRelationshipRead[];
}

export interface SpaceSearchHit {
	file_id: string;
	space_id: string;
	space_name: string;
	path: string;
	content_sha256: string;
	title: string;
	tags: string[];
}

export interface SpaceImportResult {
	file_ids: string[];
	imported: number;
}

export type SpaceSuggestionOp = 'replace' | 'delete' | 'insert_after';

export interface SpaceSuggestionRead {
	id: string;
	file_id: string;
	op: SpaceSuggestionOp;
	line: number;
	expected: string;
	new_text: string | null;
	base_sha256: string;
	created_by: string;
	created_by_name: string | null;
}

export interface SpaceSuggestionResult {
	status: string;
	id: string;
	file_id: string | null;
	content_sha256: string | null;
}

export const RELATIONSHIP_TYPES = [
	'follows',
	'contradicts',
	'supports',
	'similar_to',
	'references',
	'related'
] as const;

export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];

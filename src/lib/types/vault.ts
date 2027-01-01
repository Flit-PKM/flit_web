/** Vault API types aligned with flit_core `/api/v1` schemas. */

export interface VaultRead {
	id: string;
	name: string;
	last_seq: number;
	created_at: string;
}

export interface VaultFileListItem {
	id: string;
	vault_id: string;
	path: string;
	content_sha256: string;
	rev: number;
	byte_size: number;
	pinned: boolean;
	color: number | null;
	updated_at: string;
	tags: string[];
}

export interface VaultFileRead extends VaultFileListItem {
	content: string;
}

export interface VaultFilePatch {
	path?: string;
	pinned?: boolean;
	color?: number | null;
}

export interface VaultTagCount {
	tag: string;
	count: number;
}

export interface VaultLinkRead {
	link_kind: string;
	raw_target: string;
	target_file_id: string | null;
	subpath: string | null;
	alias: string | null;
	origin: string;
	source_file_id: string;
}

export interface VaultRelationshipRead {
	id: string;
	rel_type: string;
	source_file_id: string | null;
	target_file_id: string | null;
	raw_target: string;
}

export interface VaultLinksRead {
	outgoing: VaultLinkRead[];
	backlinks: VaultLinkRead[];
	relationships: VaultRelationshipRead[];
	inverse_relationships: VaultRelationshipRead[];
}

export interface VaultSearchHit {
	file_id: string;
	vault_id: string;
	vault_name: string;
	path: string;
	content_sha256: string;
	title: string;
}

export interface VaultImportResult {
	file_ids: string[];
	imported: number;
}

export type VaultSuggestionOp = 'replace' | 'delete' | 'insert_after';

export interface VaultSuggestionRead {
	id: string;
	file_id: string;
	op: VaultSuggestionOp;
	line: number;
	expected: string;
	new_text: string | null;
	base_sha256: string;
	created_by: string;
	created_by_name: string | null;
}

export interface VaultSuggestionResult {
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

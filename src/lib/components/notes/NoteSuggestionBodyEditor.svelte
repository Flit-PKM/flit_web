<script lang="ts">
	import NoteSuggestionHunk from './NoteSuggestionHunk.svelte';
	import {
		buildBodyEditorRows,
		joinNoteLines,
		proposalKey,
		splitNoteLines,
		type BodyEditorRow
	} from '$lib/utils/note-suggestions';
	import type { NoteLineEditRead } from '$lib/types/note-line-edit';

	let {
		noteId,
		contentSeedKey,
		content,
		acceptedContent,
		edits,
		reviewBusyKey = null,
		onChange,
		onAcceptedEdit,
		onProposedEdit,
		onProposedAccept,
		onReject
	}: {
		noteId: number;
		contentSeedKey: number;
		content: string;
		acceptedContent: string;
		edits: NoteLineEditRead[];
		reviewBusyKey?: string | null;
		onChange: (value: string) => void;
		onAcceptedEdit: (edit: NoteLineEditRead, nextLineValue: string) => void;
		onProposedEdit: (edit: NoteLineEditRead, proposedText: string) => void;
		onProposedAccept: (edit: NoteLineEditRead, proposedText: string) => void;
		onReject: (edit: NoteLineEditRead) => void;
	} = $props();

	let lineTexts = $state<string[]>([]);
	let proposedByKey = $state<Record<string, string>>({});

	const rows = $derived(buildBodyEditorRows(acceptedContent, edits));

	function syncFromContent(value: string) {
		lineTexts = splitNoteLines(value);
	}

	function emitLines() {
		onChange(joinNoteLines(lineTexts));
	}

	function proposedFor(edit: NoteLineEditRead): string {
		const key = proposalKey(edit);
		const stored = proposedByKey[key];
		if (stored !== undefined) return stored;
		return edit.new_text ?? '';
	}

	function setProposed(edit: NoteLineEditRead, value: string) {
		const key = proposalKey(edit);
		proposedByKey = { ...proposedByKey, [key]: value };
	}

	/** Prefer `content` when local line state is stale (e.g. right after accept delete). */
	function lineValue(index: number, fallback: string): string {
		const lines = splitNoteLines(content);
		if (lineTexts.length !== lines.length) {
			return lines[index] ?? fallback;
		}
		return lineTexts[index] ?? fallback;
	}

	function updateLine(index: number, value: string) {
		const next = [...lineTexts];
		while (next.length <= index) next.push('');
		next[index] = value;
		lineTexts = next;
		emitLines();
	}

	$effect(() => {
		void noteId;
		void contentSeedKey;
		void edits;
		void acceptedContent;
		void content;
		syncFromContent(content);
		proposedByKey = {};
	});

	function rowKey(row: BodyEditorRow): string {
		if (row.kind === 'line') {
			return `${contentSeedKey}:line:${row.lineIndex}`;
		}
		return `${contentSeedKey}:${proposalKey(row.edit)}`;
	}
</script>

<div class="stack stack--tight w-full" data-note-id={noteId}>
	<p class="card__meta mb-sm">
		Edit the current line to reject a proposal; edit the suggested line below to accept (with your
		text).
	</p>
	{#each rows as row (rowKey(row))}
		{#if row.kind === 'line'}
			<label class="w-full">
				<span class="visually-hidden">Line {row.lineIndex + 1}</span>
				<textarea
					class="input-plain"
					rows={1}
					value={lineValue(row.lineIndex, row.text)}
					spellcheck="true"
					oninput={(e) => {
						updateLine(row.lineIndex, e.currentTarget.value);
					}}
				></textarea>
			</label>
		{:else if row.kind === 'hunk_line'}
			<NoteSuggestionHunk
				edit={row.edit}
				acceptedText={lineValue(row.lineIndex, row.accepted)}
				proposedText={proposedFor(row.edit)}
				stale={row.stale}
				busy={reviewBusyKey != null}
				onAcceptedInput={(value) => {
					if (value !== row.edit.expected) {
						onAcceptedEdit(row.edit, value);
						return;
					}
					updateLine(row.lineIndex, value);
				}}
				onProposedInput={(value) => {
					setProposed(row.edit, value);
					onProposedEdit(row.edit, value);
				}}
				onAccept={() => onProposedAccept(row.edit, proposedFor(row.edit))}
				onReject={() => onReject(row.edit)}
			/>
		{:else}
			<NoteSuggestionHunk
				edit={row.edit}
				acceptedText={lineTexts[row.afterLine] ?? row.edit.expected}
				proposedText={proposedFor(row.edit)}
				showAccepted={false}
				stale={row.stale}
				busy={reviewBusyKey != null}
				onAcceptedInput={(value) => {
					if (value !== row.edit.expected) {
						onAcceptedEdit(row.edit, value);
						return;
					}
					if (row.afterLine >= 0) {
						updateLine(row.afterLine, value);
					}
				}}
				onProposedInput={(value) => {
					setProposed(row.edit, value);
					onProposedEdit(row.edit, value);
				}}
				onAccept={() => onProposedAccept(row.edit, proposedFor(row.edit))}
				onReject={() => onReject(row.edit)}
			/>
		{/if}
	{/each}
</div>

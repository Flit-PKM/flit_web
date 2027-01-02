<script lang="ts">
	import NoteSuggestionHunk from './NoteSuggestionHunk.svelte';
	import { buildBodyEditorRows, type BodyEditorRow } from '$lib/utils/note-suggestions';
	import type { SpaceSuggestionRead } from '$lib/types/space';

	let {
		noteId,
		contentSeedKey,
		body,
		edits,
		lineOffset = 0,
		reviewBusyId = null,
		onAccept,
		onReject
	}: {
		noteId: string;
		contentSeedKey: number;
		body: string;
		edits: SpaceSuggestionRead[];
		lineOffset?: number;
		reviewBusyId?: string | null;
		onAccept: (edit: SpaceSuggestionRead) => void;
		onReject: (edit: SpaceSuggestionRead) => void;
	} = $props();

	const rows = $derived(buildBodyEditorRows(body, edits, lineOffset));

	function rowKey(row: BodyEditorRow): string {
		if (row.kind === 'line') return `${contentSeedKey}:line:${row.lineIndex}`;
		return `${contentSeedKey}:${row.edit.id}`;
	}
</script>

<div class="stack stack--tight w-full" data-note-id={noteId}>
	{#each rows as row (rowKey(row))}
		{#if row.kind === 'line'}
			<p class="input-plain">{row.text || ' '}</p>
		{:else if row.kind === 'hunk_line'}
			<NoteSuggestionHunk
				edit={row.edit}
				acceptedText={row.accepted}
				proposedText={row.proposed}
				busy={reviewBusyId != null}
				onAccept={() => onAccept(row.edit)}
				onReject={() => onReject(row.edit)}
			/>
		{:else}
			<NoteSuggestionHunk
				edit={row.edit}
				proposedText={row.proposed}
				showAccepted={false}
				busy={reviewBusyId != null}
				onAccept={() => onAccept(row.edit)}
				onReject={() => onReject(row.edit)}
			/>
		{/if}
	{/each}
</div>

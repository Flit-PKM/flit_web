<script lang="ts">
	import { onMount } from 'svelte';
	import NoteSuggestionHunk from './NoteSuggestionHunk.svelte';
	import {
		buildBodyEditorRows,
		joinNoteLines,
		proposalKey,
		splitNoteLines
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
		onProposedAccept: (edit: NoteLineEditRead, proposedText: string) => void;
		onReject: (edit: NoteLineEditRead) => void;
	} = $props();

	let lineTexts = $state<string[]>([]);
	let proposedByKey = $state<Record<string, string>>({});
	let hostEl = $state<HTMLDivElement | null>(null);

	const rows = $derived(buildBodyEditorRows(acceptedContent, edits));

	function syncFromContent(value: string) {
		lineTexts = splitNoteLines(value);
	}

	function emitLines() {
		onChange(joinNoteLines(lineTexts));
	}

	function autosizeTextarea(el: HTMLTextAreaElement) {
		el.style.height = 'auto';
		el.style.height = `${Math.max(el.scrollHeight, 28)}px`;
	}

	function autosizeAll() {
		if (!hostEl) return;
		for (const el of hostEl.querySelectorAll<HTMLTextAreaElement>('textarea')) {
			autosizeTextarea(el);
		}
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
		syncFromContent(content);
		proposedByKey = {};
	});

	$effect(() => {
		void rows;
		void lineTexts;
		queueMicrotask(() => autosizeAll());
	});

	onMount(() => {
		autosizeAll();
	});
</script>

<div class="note-suggestion-body" bind:this={hostEl} data-note-id={noteId}>
	<p class="note-suggestion-body__hint card__meta">
		AI suggestions are shown inline. Edit the highlighted line to reject, or accept the suggestion
		below.
	</p>
	{#each rows as row (row.kind === 'line' ? `line-${row.lineIndex}` : proposalKey(row.edit))}
		{#if row.kind === 'line'}
			<label class="note-suggestion-body__plain">
				<span class="visually-hidden">Line {row.lineIndex + 1}</span>
				<textarea
					class="note-suggestion-body__plain-input"
					rows={1}
					value={lineTexts[row.lineIndex] ?? row.text}
					spellcheck="true"
					oninput={(e) => {
						updateLine(row.lineIndex, e.currentTarget.value);
						autosizeTextarea(e.currentTarget);
					}}
				></textarea>
			</label>
		{:else if row.kind === 'hunk_line'}
			<NoteSuggestionHunk
				edit={row.edit}
				acceptedText={lineTexts[row.lineIndex] ?? row.accepted}
				proposedText={proposedFor(row.edit)}
				stale={row.stale}
				busy={reviewBusyKey === proposalKey(row.edit)}
				onAcceptedInput={(value) => {
					updateLine(row.lineIndex, value);
					onAcceptedEdit(row.edit, value);
				}}
				onProposedInput={(value) => setProposed(row.edit, value)}
				onAccept={() => onProposedAccept(row.edit, proposedFor(row.edit))}
				onReject={() => onReject(row.edit)}
			/>
		{:else}
			<NoteSuggestionHunk
				edit={row.edit}
				acceptedText={lineTexts[row.afterLine] ?? row.edit.expected}
				proposedText={proposedFor(row.edit)}
				showAccepted={row.afterLine >= 0 || row.edit.expected !== ''}
				stale={row.stale}
				busy={reviewBusyKey === proposalKey(row.edit)}
				onAcceptedInput={(value) => {
					if (row.afterLine >= 0) {
						updateLine(row.afterLine, value);
					}
					onAcceptedEdit(row.edit, value);
				}}
				onProposedInput={(value) => setProposed(row.edit, value)}
				onAccept={() => onProposedAccept(row.edit, proposedFor(row.edit))}
				onReject={() => onReject(row.edit)}
			/>
		{/if}
	{/each}
</div>

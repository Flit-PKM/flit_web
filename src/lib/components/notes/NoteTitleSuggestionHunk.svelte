<script lang="ts">
	import NoteSuggestionHunk from './NoteSuggestionHunk.svelte';
	import { isLineEditStale } from '$lib/utils/note-suggestions';
	import type { NoteLineEditRead } from '$lib/types/note-line-edit';

	let {
		edit,
		acceptedTitle,
		proposedTitle,
		reviewBusyKey = null,
		onAcceptedEdit,
		onProposedInput,
		onAccept,
		onReject
	}: {
		edit: NoteLineEditRead;
		acceptedTitle: string;
		proposedTitle: string;
		reviewBusyKey?: string | null;
		onAcceptedEdit: (value: string) => void;
		onProposedInput: (value: string) => void;
		onAccept: () => void;
		onReject: () => void;
	} = $props();

	const stale = $derived(isLineEditStale(edit, acceptedTitle, []));
</script>

<NoteSuggestionHunk
	{edit}
	acceptedText={acceptedTitle}
	proposedText={proposedTitle}
	{stale}
	busy={reviewBusyKey != null}
	onAcceptedInput={onAcceptedEdit}
	{onProposedInput}
	{onAccept}
	{onReject}
/>

<script lang="ts">
	import { hunkLabel } from '$lib/utils/note-suggestions';
	import type { NoteLineEditRead } from '$lib/types/note-line-edit';

	let {
		edit,
		acceptedText = '',
		proposedText = '',
		showAccepted = true,
		stale = false,
		busy = false,
		onAcceptedInput,
		onProposedInput,
		onAccept,
		onReject
	}: {
		edit: NoteLineEditRead;
		acceptedText?: string;
		proposedText?: string;
		showAccepted?: boolean;
		stale?: boolean;
		busy?: boolean;
		onAcceptedInput: (value: string) => void;
		onProposedInput: (value: string) => void;
		onAccept: () => void;
		onReject: () => void;
	} = $props();

	const label = $derived(hunkLabel(edit));
	const isDelete = $derived(edit.op === 'delete');
	const proposedPlaceholder = $derived(isDelete ? 'This line will be removed' : 'Suggested text');
</script>

<div class="note-suggestion-hunk" class:note-suggestion-hunk--stale={stale}>
	<div class="note-suggestion-hunk__head">
		<span class="note-suggestion-hunk__label">{label}</span>
		{#if stale}
			<span class="note-suggestion-hunk__stale">No longer matches saved note</span>
		{/if}
		<div class="note-suggestion-hunk__chips">
			<button
				type="button"
				class="btn btn-primary btn--compact note-suggestion-hunk__chip"
				disabled={busy || stale}
				onclick={onAccept}
			>
				Accept
			</button>
			<button
				type="button"
				class="btn btn-secondary btn--compact note-suggestion-hunk__chip"
				disabled={busy}
				onclick={onReject}
			>
				Reject
			</button>
		</div>
	</div>
	{#if showAccepted}
		<label class="note-suggestion-hunk__field note-suggestion-hunk__field--accepted">
			<span class="visually-hidden">Current text for {label}</span>
			<textarea
				class="note-suggestion-hunk__textarea"
				rows={1}
				value={acceptedText}
				spellcheck="true"
				aria-label="Current text"
				oninput={(e) => onAcceptedInput(e.currentTarget.value)}
			></textarea>
		</label>
	{/if}
	<label class="note-suggestion-hunk__field note-suggestion-hunk__field--proposed">
		<span class="visually-hidden">Suggested text for {label}</span>
		<textarea
			class="note-suggestion-hunk__textarea"
			rows={1}
			value={proposedText}
			placeholder={proposedPlaceholder}
			readonly={isDelete}
			spellcheck="true"
			aria-label="Suggested text"
			oninput={(e) => onProposedInput(e.currentTarget.value)}
		></textarea>
	</label>
</div>

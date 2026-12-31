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
	const isInsert = $derived(edit.slot_kind === 'insert_after');
	const isDelete = $derived(edit.op === 'delete');
	const showAcceptedBody = $derived(showAccepted && !isInsert);
	const proposedPlaceholder = $derived(isDelete ? 'This line will be removed' : 'Suggested text');
	const proposedEditable = $derived(!isDelete);
</script>

<div class="suggestion-hunk stack stack--tight" class:suggestion-hunk--stale={stale}>
	<div
		class="suggestion-splice suggestion-splice--accepted"
		class:suggestion-splice--insert={isInsert}
		class:suggestion-splice--delete={isDelete && !isInsert}
		class:suggestion-splice--reject-only={isInsert}
	>
		{#if showAcceptedBody}
			<label class="suggestion-splice__field">
				<span class="visually-hidden">Current text for {label}</span>
				<textarea
					class="suggestion-splice__input suggestion-splice__input--top input-plain"
					rows={1}
					value={acceptedText}
					spellcheck="true"
					aria-label="Current text"
					oninput={(e) => onAcceptedInput(e.currentTarget.value)}
				></textarea>
			</label>
		{/if}
		<div
			class="suggestion-splice__bar cluster cluster--tight"
			class:suggestion-splice__bar--insert-line={isInsert}
			class:suggestion-splice__bar--foot={!isInsert}
		>
			<span class="suggestion-splice__label">{label}</span>
			{#if stale}
				<span class="suggestion-splice__meta">No longer matches saved note</span>
			{/if}
			<button
				type="button"
				class="btn suggestion-splice__chip suggestion-splice__chip--reject ml-auto"
				class:suggestion-splice__chip--tone-insert={isInsert}
				class:suggestion-splice__chip--tone-delete={isDelete && !isInsert}
				disabled={busy}
				onclick={onReject}
			>
				Reject
			</button>
		</div>
	</div>

	<div class="suggestion-splice suggestion-splice--proposed">
		<div class="suggestion-splice__proposed-wrap">
			<button
				type="button"
				class="btn suggestion-splice__chip suggestion-splice__chip--accept suggestion-splice__chip--corner"
				disabled={busy || stale}
				onclick={onAccept}
			>
				Accept
			</button>
			{#if proposedEditable}
				<label class="suggestion-splice__field">
					<span class="visually-hidden">Suggested text for {label}</span>
					<textarea
						class="suggestion-splice__input suggestion-splice__input--proposed input-plain"
						rows={1}
						value={proposedText}
						placeholder={proposedPlaceholder}
						spellcheck="true"
						aria-label="Suggested text"
						oninput={(e) => onProposedInput(e.currentTarget.value)}
					></textarea>
				</label>
			{:else}
				<p
					class="suggestion-splice__input suggestion-splice__input--proposed suggestion-splice__static"
					aria-hidden="true"
				>
					{proposedPlaceholder}
				</p>
			{/if}
		</div>
	</div>
</div>
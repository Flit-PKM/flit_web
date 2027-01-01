<script lang="ts">
	import { hunkLabel } from '$lib/utils/note-suggestions';
	import type { SpaceSuggestionRead } from '$lib/types/space';

	let {
		edit,
		acceptedText = '',
		proposedText = '',
		showAccepted = true,
		busy = false,
		onAccept,
		onReject
	}: {
		edit: SpaceSuggestionRead;
		acceptedText?: string;
		proposedText?: string;
		showAccepted?: boolean;
		busy?: boolean;
		onAccept: () => void;
		onReject: () => void;
	} = $props();

	const label = $derived(hunkLabel(edit));
	const isInsert = $derived(edit.op === 'insert_after');
	const isDelete = $derived(edit.op === 'delete');
	const showAcceptedBody = $derived(showAccepted && !isInsert);
	const suggestedBy = $derived(edit.created_by_name?.trim() || '');
</script>

<div class="suggestion-hunk stack stack--tight">
	<div
		class="suggestion-splice suggestion-splice--accepted"
		class:suggestion-splice--insert={isInsert}
		class:suggestion-splice--delete={isDelete && !isInsert}
		class:suggestion-splice--reject-only={isInsert}
	>
		{#if showAcceptedBody}
			<p class="suggestion-splice__input suggestion-splice__input--top suggestion-splice__static">
				{acceptedText}
			</p>
		{/if}
		<div
			class="suggestion-splice__bar cluster cluster--tight"
			class:suggestion-splice__bar--insert-line={isInsert}
			class:suggestion-splice__bar--foot={!isInsert}
		>
			<span class="suggestion-splice__label">{label}</span>
			{#if suggestedBy}
				<span class="suggestion-splice__meta">Suggested by {suggestedBy}</span>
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
				disabled={busy}
				onclick={onAccept}
			>
				Accept
			</button>
			<p
				class="suggestion-splice__input suggestion-splice__input--proposed suggestion-splice__static"
			>
				{isDelete ? 'This line will be removed' : proposedText}
			</p>
		</div>
	</div>
</div>

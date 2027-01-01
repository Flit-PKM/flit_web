<script lang="ts">
	import type { SpaceFileRead } from '$lib/types/space';
	import { formatNoteDate } from '$lib/utils/note-detail';
	import { stemOf } from '$lib/utils/space-path';
	import NoteOptionsMenu from './NoteOptionsMenu.svelte';

	let {
		note,
		liveTitle = '',
		isSaving = false,
		isFollowUp = false,
		saveError = '',
		saveStatus = 'idle' as 'idle' | 'saving' | 'saved' | 'error',
		pendingSuggestionCount = 0,
		onTitleChange,
		onFollowUp,
		onTogglePin,
		onDelete
	}: {
		note: SpaceFileRead;
		liveTitle?: string;
		isSaving?: boolean;
		isFollowUp?: boolean;
		saveError?: string;
		saveStatus?: 'idle' | 'saving' | 'saved' | 'error';
		pendingSuggestionCount?: number;
		onTitleChange: (value: string) => void;
		onFollowUp: () => void;
		onTogglePin: () => void;
		onDelete: () => void;
	} = $props();

	let optionsOpen = $state(false);
	let title = $derived(liveTitle || stemOf(note.path));

	const statusLabel = $derived(
		saveStatus === 'saving'
			? 'Saving…'
			: saveStatus === 'saved'
				? 'Saved'
				: saveStatus === 'error'
					? 'Save failed'
					: ''
	);

	function toggleOptions(event: MouseEvent) {
		event.preventDefault();
		event.stopPropagation();
		optionsOpen = !optionsOpen;
	}

	function closeOptions() {
		optionsOpen = false;
	}
</script>

<svelte:window
	onclick={() => {
		if (optionsOpen) closeOptions();
	}}
	onkeydown={(event) => {
		if (event.key === 'Escape' && optionsOpen) closeOptions();
	}}
/>

<header class="stack stack--tight">
	<div class="cluster cluster--between">
		<div class="grow">
			<input
				type="text"
				value={liveTitle}
				oninput={(e) => onTitleChange(e.currentTarget.value)}
				class="note-detail__title-input"
				placeholder="Title"
				autocomplete="off"
			/>
		</div>
		<div class="cluster cluster--start note-detail__header-actions">
			{#if pendingSuggestionCount > 0}
				<span class="note-detail__agent-edits-label" role="status">
					[{pendingSuggestionCount}] Suggestions
				</span>
			{/if}
			{#if statusLabel}
				<span class="note-save-status" role="status" aria-live="polite">{statusLabel}</span>
			{/if}
			<div class="note-list__options note-list__options--anchor">
				<button
					type="button"
					class="btn note-list__options-trigger"
					title="Note options"
					aria-haspopup="menu"
					aria-expanded={optionsOpen}
					aria-controls={`note-options-${note.id}`}
					onclick={toggleOptions}
				>
					<span class="visually-hidden">Open options for {title}</span>
					<svg class="icon_sm" viewBox="0 0 24 24">
						<path
							d="M12 6.75a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5zm0 6.5a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5zm0 6.5a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5z"
						/>
					</svg>
				</button>
				<NoteOptionsMenu
					{note}
					{title}
					isOpen={optionsOpen}
					isPinning={isSaving}
					{isFollowUp}
					onTogglePin={() => {
						onTogglePin();
						closeOptions();
					}}
					onFollowUp={() => {
						onFollowUp();
						closeOptions();
					}}
					onDelete={() => {
						onDelete();
						closeOptions();
					}}
					onClose={closeOptions}
				/>
			</div>
		</div>
	</div>
	{#if note.updated_at}
		<p class="card__meta">Updated {formatNoteDate(note.updated_at)}</p>
	{/if}
	{#if saveError}
		<p class="form-group__error note-detail__save-error">{saveError}</p>
	{/if}
</header>

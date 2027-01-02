<script lang="ts">
	import { resolve } from '$app/paths';
	import type { SpaceFileListItem } from '$lib/types/space';
	import { noteColorOklchCss, normalizeNoteHue } from '$lib/utils/note-color';
	import { formatNoteDate } from '$lib/utils/note-detail';
	import { stemOf } from '$lib/utils/space-path';
	import NoteOptionsMenu from './NoteOptionsMenu.svelte';

	let {
		note,
		isOptionsOpen = false,
		isPinning = false,
		isFollowUp = false,
		onToggleOptions,
		onTogglePin,
		onFollowUp,
		onDelete,
		onCloseOptions
	}: {
		note: SpaceFileListItem;
		isOptionsOpen?: boolean;
		isPinning?: boolean;
		isFollowUp?: boolean;
		onToggleOptions: (event: MouseEvent) => void;
		onTogglePin: () => void;
		onFollowUp: () => void;
		onDelete: () => void;
		onCloseOptions: () => void;
	} = $props();

	let hue = $derived(normalizeNoteHue(note.color));
	let title = $derived(stemOf(note.path));
	let accent = $derived(hue == null ? '' : noteColorOklchCss(hue));
</script>

<div
	class="note-list__card"
	class:note-list__card--accent={!!accent}
	style:--note-accent={accent || undefined}
>
	<a href={resolve(`/notes/${note.id}`)} class="note-list__main-link">
		<h2 class="note-list__title">{title}</h2>
		<p class="card__meta">
			{#if note.tags.length > 0}
				{note.tags.join(' · ')}
				·
			{/if}
			{#if note.updated_at}
				Updated {formatNoteDate(note.updated_at)}
			{/if}
		</p>
	</a>
	<div class="note-list__options">
		<button
			type="button"
			class="btn note-list__options-trigger"
			title="Note options"
			aria-haspopup="menu"
			aria-expanded={isOptionsOpen}
			aria-controls={`note-options-${note.id}`}
			onclick={onToggleOptions}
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
			isOpen={isOptionsOpen}
			{isPinning}
			{isFollowUp}
			{onTogglePin}
			{onFollowUp}
			{onDelete}
			onClose={onCloseOptions}
		/>
	</div>
</div>

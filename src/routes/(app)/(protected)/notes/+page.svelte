<script lang="ts">
	import { onDestroy } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/stores';
	import { isAuthenticated } from '$lib/stores/auth';
	import { apiClient } from '$lib/api/client';
	import LoadingSpinner from '$lib/components/LoadingSpinner.svelte';
	import NoteListCard from '$lib/components/notes/NoteListCard.svelte';
	import NotesTagManager from '$lib/components/notes/NotesTagManager.svelte';
	import NotesSearchFilters from '$lib/components/notes/NotesSearchFilters.svelte';
	import { captureApiError } from '$lib/utils/error-handler';
	import { debounceTrailing } from '$lib/utils/debounce';
	import { confirmAction } from '$lib/stores/confirmDialog';
	import { createNoteAndNavigate } from '$lib/utils/note-create';
	import { notesMatchingSearchHits } from '$lib/utils/note-list';
	import { stemOf } from '$lib/utils/space-path';
	import SeoHead from '$lib/components/SeoHead.svelte';
	import type { SpaceFileListItem, SpaceRead, SpaceTagCount } from '$lib/types/space';

	const notesListPath = resolve('/notes');

	function isNotesListPath(pathname: string): boolean {
		return pathname === notesListPath || pathname === `${notesListPath}/`;
	}

	let isLoading = $state(true);
	let notes = $state<SpaceFileListItem[]>([]);
	let spaces = $state<SpaceRead[]>([]);
	let tags = $state<SpaceTagCount[]>([]);
	let error = $state('');
	let loadGeneration = 0;

	let searchQuery = $state('');
	let showingSearchResults = $state(false);
	let selectedSpace = $state('');
	let selectedTag = $state('');
	let pinnedOnly = $state(false);
	const reloadNotesDebounced = debounceTrailing(() => loadNotes(), 400);

	let showTagTools = $state(false);
	let tagError = $state('');
	let isTagBusy = $state(false);

	let isCreatingNote = $state(false);
	let failedCreateNoteId = $state<string | null>(null);
	let isFollowUpNoteId = $state<string | null>(null);
	let isPinningNoteId = $state<string | null>(null);
	let activeOptionsNoteId = $state<string | null>(null);
	let notesRouteActive = $state(false);

	let pinnedNotes = $derived(showingSearchResults ? [] : notes.filter((n) => n.pinned));
	let unpinnedNotes = $derived(showingSearchResults ? notes : notes.filter((n) => !n.pinned));
	let hasActiveFilters = $derived(
		searchQuery !== '' || selectedSpace !== '' || selectedTag !== '' || pinnedOnly
	);

	async function loadMeta() {
		if (!$isAuthenticated) return;
		try {
			spaces = await apiClient.listSpaces();
			tags = await apiClient.listTags(selectedSpace || undefined);
		} catch (err) {
			captureApiError(err, { component: 'NotesList', operation: 'loadMeta' });
		}
	}

	async function loadNotes() {
		if (!$isAuthenticated) return;
		const currentGeneration = ++loadGeneration;
		isLoading = true;
		error = '';
		try {
			const listed = await apiClient.listFiles({
				space_id: selectedSpace || undefined,
				tag: selectedTag || undefined,
				pinned: pinnedOnly ? true : undefined
			});
			let next = listed;
			const query = searchQuery.trim();
			if (query) {
				const hits = await apiClient.searchFiles(
					query,
					selectedSpace || undefined,
					selectedTag || undefined
				);
				next = notesMatchingSearchHits(listed, hits);
			}
			if (currentGeneration !== loadGeneration) return;
			showingSearchResults = Boolean(query);
			notes = next;
		} catch (err) {
			if (currentGeneration !== loadGeneration) return;
			error = captureApiError(err, { component: 'NotesList', operation: 'loadNotes' });
		} finally {
			if (currentGeneration === loadGeneration) isLoading = false;
		}
	}

	function handleSearchInput(event: Event) {
		searchQuery = (event.target as HTMLInputElement).value;
		reloadNotesDebounced.schedule();
	}

	function handleSpaceChange(event: Event) {
		selectedSpace = (event.target as HTMLSelectElement).value;
		void loadMeta();
		void loadNotes();
	}

	function handleTagChange(event: Event) {
		selectedTag = (event.target as HTMLSelectElement).value;
		void loadNotes();
	}

	function handlePinnedChange(event: Event) {
		pinnedOnly = (event.target as HTMLInputElement).checked;
		void loadNotes();
	}

	function clearFilters() {
		searchQuery = '';
		selectedSpace = '';
		selectedTag = '';
		pinnedOnly = false;
		void loadMeta();
		void loadNotes();
	}

	async function createNewNote() {
		if (!$isAuthenticated) return;
		isCreatingNote = true;
		error = '';
		failedCreateNoteId = null;
		const result = await createNoteAndNavigate({
			apiClient,
			goto,
			resolve,
			spaceId: selectedSpace || undefined
		});
		if (!result.success) {
			error = captureApiError(new Error(result.error), {
				component: 'NotesList',
				operation: 'createNote'
			});
			if (result.createdNoteId != null) failedCreateNoteId = result.createdNoteId;
		}
		isCreatingNote = false;
	}

	async function followUpNote(oldNoteId: string) {
		if (!$isAuthenticated || isFollowUpNoteId != null) return;
		isFollowUpNoteId = oldNoteId;
		error = '';
		failedCreateNoteId = null;
		const result = await createNoteAndNavigate({
			apiClient,
			goto,
			resolve,
			followFromNoteId: oldNoteId
		});
		if (!result.success) {
			error = captureApiError(new Error(result.error), {
				component: 'NotesList',
				operation: 'followUpNote',
				sourceNoteId: oldNoteId
			});
			if (result.createdNoteId != null) failedCreateNoteId = result.createdNoteId;
		}
		isFollowUpNoteId = null;
	}

	async function deleteFailedDraftNote() {
		if (failedCreateNoteId == null) return;
		try {
			await apiClient.deleteFile(failedCreateNoteId);
			failedCreateNoteId = null;
			error = '';
		} catch (err) {
			error = captureApiError(err, { component: 'NotesList', operation: 'deleteFailedDraftNote' });
		}
	}

	function openFailedDraftNote() {
		if (failedCreateNoteId == null) return;
		void goto(resolve(`/notes/${failedCreateNoteId}`));
	}

	function toggleNoteOptions(noteId: string) {
		activeOptionsNoteId = activeOptionsNoteId === noteId ? null : noteId;
	}

	async function deleteNote(noteId: string, noteTitle: string) {
		if (!$isAuthenticated) return;
		if (!(await confirmAction(`Delete note "${noteTitle}"? This cannot be undone.`))) return;
		error = '';
		try {
			await apiClient.deleteFile(noteId);
			notes = notes.filter((n) => n.id !== noteId);
		} catch (err) {
			error = captureApiError(err, { component: 'NotesList', operation: 'deleteNote', noteId });
		}
	}

	function closeNoteOptions() {
		activeOptionsNoteId = null;
	}

	async function togglePin(noteItem: SpaceFileListItem) {
		if (!$isAuthenticated || isPinningNoteId != null) return;
		isPinningNoteId = noteItem.id;
		error = '';
		try {
			const updated = await apiClient.patchFile(noteItem.id, { pinned: !noteItem.pinned });
			notes = notes.map((n) => (n.id === noteItem.id ? { ...n, ...updated } : n));
			closeNoteOptions();
		} catch (err) {
			error = captureApiError(err, {
				component: 'NotesList',
				operation: 'togglePin',
				noteId: noteItem.id
			});
		} finally {
			isPinningNoteId = null;
		}
	}

	async function renameTag(tag: string, name: string) {
		const next = name.trim().replace(/^#/, '');
		if (!next) return;
		isTagBusy = true;
		tagError = '';
		try {
			await apiClient.renameTag(tag, next, selectedSpace || undefined);
			if (selectedTag === tag) selectedTag = next;
			await loadMeta();
			await loadNotes();
		} catch (err) {
			tagError = captureApiError(err, { component: 'NotesList', operation: 'renameTag' });
		} finally {
			isTagBusy = false;
		}
	}

	async function deleteTag(tag: string) {
		if (!(await confirmAction(`Delete tag "${tag}" from all notes?`))) return;
		isTagBusy = true;
		tagError = '';
		try {
			await apiClient.deleteTag(tag, selectedSpace || undefined);
			if (selectedTag === tag) selectedTag = '';
			await loadMeta();
			await loadNotes();
		} catch (err) {
			tagError = captureApiError(err, { component: 'NotesList', operation: 'deleteTag' });
		} finally {
			isTagBusy = false;
		}
	}

	$effect(() => {
		if (!$isAuthenticated || !isNotesListPath($page.url.pathname)) {
			notesRouteActive = false;
			return;
		}
		const returning = notesRouteActive;
		notesRouteActive = true;
		if (!returning) {
			const tagParam = $page.url.searchParams.get('tag');
			if (tagParam) selectedTag = decodeURIComponent(tagParam);
			void loadMeta();
			void loadNotes();
		}
	});

	onDestroy(() => {
		reloadNotesDebounced.cancel();
	});
</script>

<SeoHead title="Notes – Flit Web" description="Your Flit Web notes." />
<svelte:window
	onclick={() => {
		if (activeOptionsNoteId !== null) closeNoteOptions();
	}}
	onkeydown={(event) => {
		if (event.key === 'Escape' && activeOptionsNoteId !== null) closeNoteOptions();
	}}
/>

<h1>Notes</h1>

<NotesSearchFilters
	{searchQuery}
	{selectedSpace}
	{selectedTag}
	{pinnedOnly}
	{spaces}
	{tags}
	{hasActiveFilters}
	{isCreatingNote}
	{showTagTools}
	onSearchInput={handleSearchInput}
	onSpaceChange={handleSpaceChange}
	onTagChange={handleTagChange}
	onPinnedChange={handlePinnedChange}
	onClearFilters={clearFilters}
	onToggleTags={() => (showTagTools = !showTagTools)}
	onCreateNote={createNewNote}
/>
<NotesTagManager
	open={showTagTools}
	{tags}
	busy={isTagBusy}
	error={tagError}
	onRename={(tag, name) => void renameTag(tag, name)}
	onDelete={(tag) => void deleteTag(tag)}
/>

{#if isLoading}
	<div class="loading">
		<LoadingSpinner />
		<span>Loading notes...</span>
	</div>
{:else if error}
	<div class="card stack stack--tight">
		<p class="section-title">Could not load notes</p>
		<p class="card__meta">{error}</p>
		{#if failedCreateNoteId != null}
			<div class="card__actions">
				<button type="button" class="btn btn-secondary" onclick={openFailedDraftNote}>
					Open draft note
				</button>
				<button type="button" class="btn btn-danger" onclick={deleteFailedDraftNote}>
					Delete draft
				</button>
			</div>
		{/if}
	</div>
{:else if notes.length === 0}
	{#if hasActiveFilters}
		<p class="card__meta">No notes match your filters.</p>
		<button type="button" onclick={clearFilters} class="btn-text">Clear filters</button>
	{:else}
		<p class="card__meta">Nothing here yet.</p>
	{/if}
{:else}
	<p class="muted">
		{notes.length} note{notes.length === 1 ? '' : 's'}
	</p>
	{#if pinnedNotes.length > 0}
		<section class="notes-pinned" aria-label="Pinned notes">
			<h2 class="notes-pinned__title">Pinned</h2>
			<div class="notes-pinned__list">
				{#each pinnedNotes as note (note.id)}
					<NoteListCard
						{note}
						isOptionsOpen={activeOptionsNoteId === note.id}
						isPinning={isPinningNoteId != null}
						isFollowUp={isFollowUpNoteId === note.id}
						onToggleOptions={(e) => {
							e.preventDefault();
							e.stopPropagation();
							toggleNoteOptions(note.id);
						}}
						onTogglePin={() => void togglePin(note)}
						onFollowUp={() => {
							followUpNote(note.id);
							closeNoteOptions();
						}}
						onDelete={() => {
							deleteNote(note.id, stemOf(note.path));
							closeNoteOptions();
						}}
						onCloseOptions={closeNoteOptions}
					/>
				{/each}
			</div>
		</section>
	{/if}
	{#each unpinnedNotes as note (note.id)}
		<NoteListCard
			{note}
			isOptionsOpen={activeOptionsNoteId === note.id}
			isPinning={isPinningNoteId != null}
			isFollowUp={isFollowUpNoteId === note.id}
			onToggleOptions={(e) => {
				e.preventDefault();
				e.stopPropagation();
				toggleNoteOptions(note.id);
			}}
			onTogglePin={() => void togglePin(note)}
			onFollowUp={() => {
				followUpNote(note.id);
				closeNoteOptions();
			}}
			onDelete={() => {
				deleteNote(note.id, stemOf(note.path));
				closeNoteOptions();
			}}
			onCloseOptions={closeNoteOptions}
		/>
	{/each}
{/if}

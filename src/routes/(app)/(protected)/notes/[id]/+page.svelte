<script lang="ts">
	import { onMount } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { get } from 'svelte/store';
	import { browser } from '$app/environment';
	import { beforeNavigate, goto, onNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/stores';
	import { isAuthenticated } from '$lib/stores/auth';
	import { apiClient, HttpError } from '$lib/api/client';
	import { captureApiError } from '$lib/utils/error-handler';
	import { debounceTrailing } from '$lib/utils/debounce';
	import {
		cleanupDraftNoteIfUnused,
		clearDraftNote,
		createNoteAndNavigate,
		isDefaultNewNote
	} from '$lib/utils/note-create';
	import LoadingSpinner from '$lib/components/LoadingSpinner.svelte';
	import NoteTagsPanel from '$lib/components/notes/NoteTagsPanel.svelte';
	import NoteDetailHeader from '$lib/components/notes/NoteDetailHeader.svelte';
	import NoteSuggestionBodyEditor from '$lib/components/notes/NoteSuggestionBodyEditor.svelte';
	import NoteSuggestionHunk from '$lib/components/notes/NoteSuggestionHunk.svelte';
	import NoteRelationshipsPanel, {
		type RelationshipRow
	} from '$lib/components/notes/NoteRelationshipsPanel.svelte';
	import NoteColorSlider from '$lib/components/notes/NoteColorSlider.svelte';
	import NoteSearchPopup from '$lib/components/notes/NoteSearchPopup.svelte';
	import SeoHead from '$lib/components/SeoHead.svelte';
	import { confirmAction } from '$lib/stores/confirmDialog';
	import {
		normalizeNoteContent,
		normalizeNoteTitle,
		formatRelationshipLabel
	} from '$lib/utils/note-detail';
	import { bodyLineOffset } from '$lib/utils/note-suggestions';
	import {
		asWikilink,
		joinNote,
		noteRelationships,
		noteTags,
		setFrontmatterList,
		splitNote,
		wikiTarget
	} from '$lib/utils/frontmatter';
	import { folderOf, pathForTitle, stemOf, wikiLinkTarget } from '$lib/utils/space-path';
	import { noteColorOklchCss, normalizeNoteHue } from '$lib/utils/note-color';
	import {
		RELATIONSHIP_TYPES,
		type RelationshipType,
		type SpaceFileListItem,
		type SpaceFileRead,
		type SpaceLinksRead,
		type SpaceSearchHit,
		type SpaceSuggestionRead,
		type SpaceTagCount
	} from '$lib/types/space';
	import type { Component } from 'svelte';

	type NoteMarkdownEditorProps = {
		noteId: string;
		initialContent: string;
		onChange: (value: string) => void;
	};

	let NoteBodyEditor = $state<Component<NoteMarkdownEditorProps> | null>(null);

	if (browser) {
		void import('$lib/components/NoteMarkdownEditor.svelte').then((m) => {
			NoteBodyEditor = m.default;
		});
	}

	const AUTOSAVE_DEBOUNCE_MS = 30_000;
	const EDITS_POLL_MS = 60_000;

	let isLoading = $state(true);
	let note = $state<SpaceFileRead | null>(null);
	let error = $state('');
	let catalog = $state<SpaceFileListItem[]>([]);
	let tagCatalog = $state<SpaceTagCount[]>([]);
	let links = $state<SpaceLinksRead | null>(null);

	let isFollowUp = $state(false);
	let liveTitle = $state('');
	let latestBody = $state('');
	let lastSyncedTitle = $state('');
	let lastSyncedBody = $state('');
	let liveColor = $state<number | null>(null);
	let lastSyncedColor = $state<number | null>(null);
	let saveError = $state('');
	let isSaving = $state(false);
	let addTag = $state('');
	let addRelType = $state<RelationshipType>('related');

	let showNoteSearchPopup = $state(false);
	let noteSearchQuery = $state('');
	let noteSearchResults = $state<SpaceSearchHit[]>([]);
	let noteSearchLoading = $state(false);
	let noteSearchError = $state('');
	let noteSearchDebounce: ReturnType<typeof setTimeout> | null = null;
	let noteSearchInputEl = $state<HTMLInputElement | null>(null);

	let showJumpToBottom = $state(false);
	let showJumpToTop = $state(false);
	let relatedTitles = $state(new SvelteMap<string, string>());

	let saveRequestId = 0;
	let saveInFlight: Promise<void> | null = null;
	let saveStatus = $state<'idle' | 'saving' | 'saved' | 'error'>('idle');
	let metaEditing = $state(false);
	let pendingSuggestions = $state<SpaceSuggestionRead[]>([]);
	let reviewBusyId = $state<string | null>(null);
	let editorContentKey = $state(0);

	function isTitleDirty(): boolean {
		return normalizeNoteTitle(liveTitle) !== normalizeNoteTitle(lastSyncedTitle);
	}

	function isBodyDirty(): boolean {
		return normalizeNoteContent(latestBody) !== normalizeNoteContent(lastSyncedBody);
	}

	function isColorDirty(): boolean {
		return liveColor !== lastSyncedColor;
	}

	function isDirtyAgainstBaseline(): boolean {
		return isTitleDirty() || isBodyDirty() || isColorDirty();
	}

	function hydrate(data: SpaceFileRead): void {
		note = data;
		const split = splitNote(data.content);
		liveTitle = stemOf(data.path);
		latestBody = split.body;
		liveColor = normalizeNoteHue(data.color);
		lastSyncedTitle = liveTitle;
		lastSyncedBody = split.body;
		lastSyncedColor = liveColor;
	}

	async function refreshNote(fileId: string): Promise<void> {
		const [data, suggestionRows, linkData, files] = await Promise.all([
			apiClient.getFile(fileId),
			apiClient.listSuggestions(fileId),
			apiClient.getFileLinks(fileId),
			apiClient.listFiles()
		]);
		hydrate(data);
		pendingSuggestions = suggestionRows;
		links = linkData;
		catalog = files;
		relatedTitles = titlesFromCatalog(files, linkData);
		editorContentKey += 1;
		autosave.cancel();
	}

	function titlesFromCatalog(files: SpaceFileListItem[], linkData: SpaceLinksRead | null) {
		const map = new SvelteMap<string, string>();
		for (const file of files) map.set(file.id, stemOf(file.path));
		if (linkData) {
			for (const link of linkData.backlinks) {
				if (!map.has(link.source_file_id)) map.set(link.source_file_id, link.raw_target);
			}
		}
		return map;
	}

	function resolveTargetId(raw: string): string | null {
		const target = wikiTarget(raw).toLowerCase();
		const matches = catalog.filter((file) => {
			const stem = stemOf(file.path).toLowerCase();
			const path = file.path.toLowerCase().replace(/\.md$/, '');
			return stem === target || path === target || file.path.toLowerCase() === target;
		});
		return matches.length === 1 ? matches[0]!.id : (matches[0]?.id ?? null);
	}

	let relationshipRows = $derived.by((): RelationshipRow[] => {
		if (!note) return [];
		const fm = noteRelationships(note.content);
		const rows: RelationshipRow[] = [];
		for (const relType of RELATIONSHIP_TYPES) {
			for (const raw of fm[relType]) {
				rows.push({
					relType,
					label: formatRelationshipLabel(relType),
					target: raw,
					fileId: resolveTargetId(raw),
					editable: true,
					raw
				});
			}
		}
		for (const inv of links?.inverse_relationships ?? []) {
			const fileId = inv.target_file_id;
			rows.push({
				relType: inv.rel_type,
				label: formatRelationshipLabel(inv.rel_type),
				target: fileId ? (relatedTitles.get(fileId) ?? inv.raw_target) : inv.raw_target,
				fileId,
				editable: false,
				raw: inv.raw_target
			});
		}
		return rows;
	});

	let bodySuggestions = $derived.by(() => {
		if (!note) return [];
		const offset = bodyLineOffset(note.content, splitNote(note.content).body);
		return pendingSuggestions.filter(
			(edit) => edit.line >= offset || (edit.op === 'insert_after' && edit.line >= offset - 1)
		);
	});
	let frontmatterSuggestions = $derived(
		pendingSuggestions.filter((edit) => !bodySuggestions.some((body) => body.id === edit.id))
	);
	let lineOffset = $derived(note ? bodyLineOffset(note.content, splitNote(note.content).body) : 0);
	let useSuggestionBodyEditor = $derived(bodySuggestions.length > 0);
	let noteAccent = $derived(liveColor == null ? '' : noteColorOklchCss(liveColor));
	let notePageTinted = $derived(noteAccent !== '');
	let currentTags = $derived(note ? noteTags(note.content) : []);
	let availableTags = $derived(
		tagCatalog.map((item) => item.tag).filter((tag) => !currentTags.includes(tag))
	);

	async function persistContent(nextContent: string): Promise<void> {
		if (!note) return;
		const updated = await apiClient.putFile(note.id, nextContent, note.content_sha256);
		hydrate(updated);
		links = await apiClient.getFileLinks(updated.id);
		pendingSuggestions = await apiClient.listSuggestions(updated.id);
	}

	async function flushNoteToServer() {
		if (!note || !isDirtyAgainstBaseline()) return;
		const title = normalizeNoteTitle(liveTitle);
		const body = latestBody;
		if (isTitleDirty() && !title) {
			saveError = 'Title is required.';
			return;
		}

		const run = (async () => {
			const id = ++saveRequestId;
			saveError = '';
			isSaving = true;
			saveStatus = 'saving';
			try {
				let current = note!;
				if (isBodyDirty()) {
					current = await apiClient.putFile(
						current.id,
						joinNote(splitNote(current.content).prefix, body),
						current.content_sha256
					);
				}
				if (isTitleDirty()) {
					current = await apiClient.patchFile(current.id, {
						path: pathForTitle(title, folderOf(current.path))
					});
				}
				if (isColorDirty()) {
					current = await apiClient.patchFile(current.id, { color: liveColor });
				}
				if (id !== saveRequestId) return;
				hydrate(current);
				if (!isDefaultNewNote(stemOf(current.path), splitNote(current.content).body)) {
					clearDraftNote(current.id);
				}
				saveStatus = 'saved';
			} catch (err) {
				if (id === saveRequestId) {
					saveError = captureApiError(err, {
						component: 'NoteDetail',
						operation: 'autosaveNote',
						noteId: note!.id
					});
					saveStatus = 'error';
				}
			} finally {
				if (id === saveRequestId) isSaving = false;
			}
		})();
		saveInFlight = run;
		try {
			await run;
		} finally {
			if (saveInFlight === run) saveInFlight = null;
		}
	}

	const autosave = debounceTrailing(flushNoteToServer, AUTOSAVE_DEBOUNCE_MS);

	async function ensureNotePersisted(): Promise<void> {
		await autosave.flush();
		if (saveInFlight) await saveInFlight;
		while (isDirtyAgainstBaseline()) {
			await flushNoteToServer();
			if (saveError) break;
		}
	}

	function scheduleAutosave() {
		saveError = '';
		if (isDirtyAgainstBaseline()) autosave.schedule();
		else autosave.cancel();
	}

	function onTitleInput(value: string) {
		liveTitle = value;
		scheduleAutosave();
	}

	function onEditorContentChange(value: string) {
		latestBody = value;
		scheduleAutosave();
	}

	async function acceptSuggestion(edit: SpaceSuggestionRead) {
		if (!note) return;
		reviewBusyId = edit.id;
		saveError = '';
		try {
			await ensureNotePersisted();
			await apiClient.acceptSuggestion(edit.id);
			await refreshNote(note.id);
		} catch (err) {
			saveError = captureApiError(err, {
				component: 'NoteDetail',
				operation: 'acceptSuggestion',
				noteId: note.id
			});
		} finally {
			reviewBusyId = null;
		}
	}

	async function rejectSuggestion(edit: SpaceSuggestionRead) {
		if (!note) return;
		reviewBusyId = edit.id;
		saveError = '';
		try {
			await apiClient.rejectSuggestion(edit.id);
			pendingSuggestions = await apiClient.listSuggestions(note.id);
		} catch (err) {
			saveError = captureApiError(err, {
				component: 'NoteDetail',
				operation: 'rejectSuggestion',
				noteId: note.id
			});
		} finally {
			reviewBusyId = null;
		}
	}

	async function writeFrontmatter(nextContent: string) {
		if (!note) return;
		isSaving = true;
		saveError = '';
		try {
			await ensureNotePersisted();
			await persistContent(nextContent);
		} catch (err) {
			saveError = captureApiError(err, {
				component: 'NoteDetail',
				operation: 'writeFrontmatter',
				noteId: note.id
			});
		} finally {
			isSaving = false;
		}
	}

	async function addNoteTag() {
		if (!note) return;
		const tag = addTag.trim().replace(/^#/, '');
		if (!tag) return;
		const next = [...currentTags.filter((item) => item.toLowerCase() !== tag.toLowerCase()), tag];
		await writeFrontmatter(setFrontmatterList(note.content, 'tags', next));
		addTag = '';
		tagCatalog = await apiClient.listTags();
	}

	async function removeNoteTag(tag: string) {
		if (!note) return;
		await writeFrontmatter(
			setFrontmatterList(
				note.content,
				'tags',
				currentTags.filter((item) => item !== tag)
			)
		);
	}

	async function addRelationship(hit: SpaceSearchHit) {
		if (!note) return;
		const target = wikiLinkTarget(hit.path, catalog);
		const current = noteRelationships(note.content)[addRelType];
		const link = asWikilink(target);
		if (current.includes(link)) return;
		await writeFrontmatter(setFrontmatterList(note.content, addRelType, [...current, link]));
	}

	async function removeRelationship(row: RelationshipRow) {
		if (!note || !row.editable) return;
		const key = row.relType as RelationshipType;
		const current = noteRelationships(note.content)[key] ?? [];
		await writeFrontmatter(
			setFrontmatterList(
				note.content,
				key,
				current.filter((item) => item !== row.raw)
			)
		);
	}

	async function followUpNoteFromDetail() {
		if (!note || isFollowUp || isSaving) return;
		isFollowUp = true;
		saveError = '';
		const result = await createNoteAndNavigate({
			apiClient,
			goto,
			resolve,
			followFromNoteId: note.id
		});
		if (!result.success) {
			saveError = captureApiError(new Error(result.error), {
				component: 'NoteDetail',
				operation: 'followUpNoteFromDetail',
				sourceNoteId: note.id
			});
		}
		isFollowUp = false;
	}

	async function deleteNote() {
		if (!note || isSaving) return;
		isSaving = true;
		if (!(await confirmAction('Delete this note? This cannot be undone.'))) {
			isSaving = false;
			return;
		}
		saveError = '';
		try {
			await ensureNotePersisted();
			await apiClient.deleteFile(note.id);
			await goto(resolve('/notes'));
		} catch (err) {
			saveError = err instanceof HttpError ? err.message : 'Failed to delete note.';
		} finally {
			isSaving = false;
		}
	}

	async function toggleNotePinned() {
		if (!note || isSaving) return;
		saveError = '';
		isSaving = true;
		try {
			await ensureNotePersisted();
			const updated = await apiClient.patchFile(note.id, { pinned: !note.pinned });
			note = {
				...note,
				pinned: updated.pinned,
				color: updated.color,
				updated_at: updated.updated_at
			};
		} catch (err) {
			saveError = captureApiError(err, {
				component: 'NoteDetail',
				operation: 'toggleNotePinned',
				noteId: note.id
			});
		} finally {
			isSaving = false;
		}
	}

	function onBeforeUnload(event: BeforeUnloadEvent): void {
		if (!note || !isDirtyAgainstBaseline()) return;
		event.preventDefault();
		event.returnValue = '';
	}

	function onVisibilityChange(): void {
		if (document.visibilityState === 'hidden') {
			if (!note || !isDirtyAgainstBaseline()) return;
			void ensureNotePersisted();
			return;
		}
		if (note) void apiClient.listSuggestions(note.id).then((rows) => (pendingSuggestions = rows));
	}

	beforeNavigate(async ({ cancel }) => {
		await ensureNotePersisted();
		if (note && isDirtyAgainstBaseline()) {
			const msg = saveError
				? 'Changes could not be saved. Leave this page anyway? Unsaved edits will be lost.'
				: 'You have unsaved changes. Leave anyway?';
			if (!confirm(msg)) {
				cancel();
				return;
			}
		}
	});

	// beforeNavigate does not wait for promises; onNavigate does, so the list
	// reloads only after an unused draft has been deleted.
	onNavigate(async () => {
		if (note && !isDirtyAgainstBaseline()) {
			await cleanupDraftNoteIfUnused(apiClient, note.id, liveTitle, latestBody);
		}
	});

	$effect(() => {
		if (!note) return;
		if (!isDefaultNewNote(liveTitle, latestBody)) clearDraftNote(note.id);
	});

	$effect(() => {
		if (!showNoteSearchPopup) return;
		const q = noteSearchQuery;
		const currentNoteId = note?.id;
		if (noteSearchDebounce) clearTimeout(noteSearchDebounce);
		noteSearchDebounce = setTimeout(async () => {
			noteSearchLoading = true;
			noteSearchError = '';
			try {
				if (!q.trim()) {
					noteSearchResults = [];
				} else {
					const hits = await apiClient.searchFiles(q.trim());
					noteSearchResults = hits.filter((hit) => hit.file_id !== currentNoteId);
				}
			} catch (err) {
				noteSearchResults = [];
				noteSearchError = captureApiError(err, {
					component: 'NoteDetail',
					operation: 'searchNotes'
				});
			} finally {
				noteSearchLoading = false;
			}
			noteSearchDebounce = null;
		}, 300);
		return () => {
			if (noteSearchDebounce) clearTimeout(noteSearchDebounce);
		};
	});

	$effect(() => {
		const id = $page.params.id;
		const auth = $isAuthenticated;
		if (!auth) {
			isLoading = false;
			return;
		}
		if (!id) {
			error = 'Invalid note.';
			note = null;
			isLoading = false;
			return;
		}
		isLoading = true;
		error = '';
		note = null;
		refreshNote(id)
			.then(async () => {
				tagCatalog = await apiClient.listTags();
			})
			.catch((err) => {
				if (get(page).params.id !== id) return;
				error =
					err instanceof HttpError && err.status === 404
						? 'Note not found.'
						: err instanceof HttpError
							? err.message
							: 'Failed to load note. Please try again.';
			})
			.finally(() => {
				if (get(page).params.id === id) isLoading = false;
			});
		return () => {
			void autosave.flush();
		};
	});

	$effect(() => {
		const id = note?.id;
		if (!browser || !id || isLoading || error) return;
		const poll = setInterval(() => {
			void apiClient.listSuggestions(id).then((rows) => {
				pendingSuggestions = rows;
			});
		}, EDITS_POLL_MS);
		return () => clearInterval(poll);
	});

	function updateJumpVisibility() {
		if (!browser || isLoading || !!error || !note) {
			showJumpToBottom = false;
			showJumpToTop = false;
			return;
		}
		const doc = document.documentElement;
		const totalHeight = Math.max(doc.scrollHeight, document.body.scrollHeight);
		const viewportHeight = window.innerHeight;
		const scrollTop = window.scrollY || doc.scrollTop || 0;
		const isLongContent = totalHeight > viewportHeight + 120;
		showJumpToBottom = isLongContent && scrollTop + viewportHeight < totalHeight - 120;
		showJumpToTop = isLongContent && scrollTop > 120;
	}

	onMount(() => {
		updateJumpVisibility();
		const onScroll = () => updateJumpVisibility();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		window.addEventListener('beforeunload', onBeforeUnload);
		document.addEventListener('visibilitychange', onVisibilityChange);
		return () => {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
			window.removeEventListener('beforeunload', onBeforeUnload);
			document.removeEventListener('visibilitychange', onVisibilityChange);
		};
	});

	let documentTitle = $derived(
		note ? `${liveTitle.trim() || stemOf(note.path)} – Notes` : 'Note – Flit Web'
	);
</script>

<SeoHead
	title={documentTitle}
	description={note ? liveTitle.trim() || stemOf(note.path) : 'Note detail'}
/>
<div class="stack stack--roomy" style:--note-accent={noteAccent || undefined}>
	<a href={resolve('/notes')} class="mt-sm note-page__back-link">← Back to Notes</a>
	{#if isLoading}
		<div class="card">
			<p class="loading loading--inline-start">
				<LoadingSpinner />
				<span>Loading note…</span>
			</p>
		</div>
	{:else if error}
		<div class="note-error">
			<p class="section-title">Could not load note</p>
			<p class="card__meta">{error}</p>
		</div>
	{:else if note}
		<article class="stack stack--spacious" class:note-detail--tinted={notePageTinted}>
			<NoteDetailHeader
				{note}
				{liveTitle}
				{isSaving}
				{isFollowUp}
				{saveError}
				{saveStatus}
				pendingSuggestionCount={pendingSuggestions.length}
				onTitleChange={onTitleInput}
				onFollowUp={followUpNoteFromDetail}
				onTogglePin={() => void toggleNotePinned()}
				onDelete={deleteNote}
			/>

			{#each frontmatterSuggestions as edit (edit.id)}
				<NoteSuggestionHunk
					{edit}
					acceptedText={edit.expected}
					proposedText={edit.new_text ?? ''}
					busy={reviewBusyId != null}
					onAccept={() => void acceptSuggestion(edit)}
					onReject={() => void rejectSuggestion(edit)}
				/>
			{/each}

			<div class="stack stack--tight">
				{#if browser}
					{#key `${note.id}-${editorContentKey}`}
						{#if useSuggestionBodyEditor}
							<NoteSuggestionBodyEditor
								noteId={note.id}
								contentSeedKey={editorContentKey}
								body={lastSyncedBody}
								edits={bodySuggestions}
								{lineOffset}
								{reviewBusyId}
								onAccept={(edit) => void acceptSuggestion(edit)}
								onReject={(edit) => void rejectSuggestion(edit)}
							/>
						{:else if NoteBodyEditor}
							<NoteBodyEditor
								noteId={note.id}
								initialContent={latestBody}
								onChange={onEditorContentChange}
							/>
						{:else}
							<p class="card__meta">Loading editor…</p>
						{/if}
					{/key}
				{/if}
			</div>

			<footer class={['note-detail__meta', { 'note-detail__meta--editing': metaEditing }]}>
				{#if !metaEditing}
					<div class="note-detail__meta-actions">
						<button
							type="button"
							class="btn-text"
							aria-expanded={false}
							onclick={() => (metaEditing = true)}
						>
							Edit
						</button>
					</div>
				{/if}

				<NoteTagsPanel
					tags={currentTags}
					{availableTags}
					{addTag}
					{isSaving}
					editing={metaEditing}
					onAddTagChange={(tag) => (addTag = tag)}
					onAddTag={() => void addNoteTag()}
					onRemoveTag={(tag) => void removeNoteTag(tag)}
				/>

				<NoteRelationshipsPanel
					rows={relationshipRows}
					backlinks={links?.backlinks ?? []}
					titles={relatedTitles}
					{addRelType}
					{isSaving}
					editing={metaEditing}
					onAddRelTypeChange={(t) => (addRelType = t)}
					onOpenSearch={() => {
						showNoteSearchPopup = true;
						noteSearchQuery = '';
						noteSearchResults = [];
						noteSearchError = '';
						setTimeout(() => noteSearchInputEl?.focus(), 0);
					}}
					onRemoveRelationship={(row) => void removeRelationship(row)}
				/>

				{#if metaEditing}
					<NoteColorSlider
						{liveColor}
						disabled={isSaving}
						onColorChange={(hue) => {
							liveColor = hue;
							scheduleAutosave();
						}}
					/>
					<div class="note-detail__meta-actions">
						<button
							type="button"
							class="btn-text"
							aria-expanded={true}
							onclick={() => (metaEditing = false)}
						>
							Done
						</button>
					</div>
				{/if}
			</footer>
		</article>
	{/if}
</div>

{#if showJumpToTop || showJumpToBottom}
	<div class="note-page__jump-nav">
		{#if showJumpToTop}
			<button
				type="button"
				onclick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
				class="btn note-page__jump-btn"
				aria-label="Jump to top"
				title="Jump to top"
			>
				<svg class="icon_sm" viewBox="0 0 24 24" aria-hidden="true">
					<path d="M6 15l6-6 6 6" />
				</svg>
			</button>
		{/if}
		{#if showJumpToBottom}
			<button
				type="button"
				onclick={() =>
					window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' })}
				class="btn note-page__jump-btn"
				aria-label="Jump to bottom"
				title="Jump to bottom"
			>
				<svg class="icon_sm" viewBox="0 0 24 24" aria-hidden="true">
					<path d="M6 9l6 6 6-6" />
				</svg>
			</button>
		{/if}
	</div>
{/if}

<NoteSearchPopup
	open={showNoteSearchPopup}
	query={noteSearchQuery}
	results={noteSearchResults}
	loading={noteSearchLoading}
	error={noteSearchError}
	bind:inputEl={noteSearchInputEl}
	onQueryChange={(v) => (noteSearchQuery = v)}
	onSelect={(hit) => {
		void addRelationship(hit).then(() => {
			showNoteSearchPopup = false;
		});
	}}
	onClose={() => (showNoteSearchPopup = false)}
	onKeydown={(e) => {
		if (e.key === 'Escape') showNoteSearchPopup = false;
	}}
/>

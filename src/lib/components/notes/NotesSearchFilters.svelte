<script lang="ts">
	import type { SpaceRead, SpaceTagCount } from '$lib/types/space';

	let {
		searchQuery = '',
		selectedSpace = '',
		selectedTag = '',
		pinnedOnly = false,
		spaces = [],
		tags = [],
		hasActiveFilters = false,
		isCreatingNote = false,
		showTagTools = false,
		onSearchInput,
		onSpaceChange,
		onTagChange,
		onPinnedChange,
		onClearFilters,
		onToggleTags,
		onCreateNote
	}: {
		searchQuery?: string;
		selectedSpace?: string;
		selectedTag?: string;
		pinnedOnly?: boolean;
		spaces?: SpaceRead[];
		tags?: SpaceTagCount[];
		hasActiveFilters?: boolean;
		isCreatingNote?: boolean;
		showTagTools?: boolean;
		onSearchInput: (event: Event) => void;
		onSpaceChange: (event: Event) => void;
		onTagChange: (event: Event) => void;
		onPinnedChange: (event: Event) => void;
		onClearFilters: () => void;
		onToggleTags: () => void;
		onCreateNote: () => void;
	} = $props();
</script>

<div class="stack stack--roomy mb-md w-full">
	<div class="cluster cluster--roomy w-full">
		<div class="filter-search">
			<label class="visually-hidden" for="notes-search">Search notes</label>
			<input
				id="notes-search"
				type="text"
				placeholder="Search notes…"
				value={searchQuery}
				oninput={onSearchInput}
				class="input wide"
			/>
		</div>
		<div class="filter-category">
			<label class="visually-hidden" for="space-filter">Space</label>
			<select id="space-filter" value={selectedSpace} onchange={onSpaceChange} class="input wide">
				<option value="">All spaces</option>
				{#each spaces as space (space.id)}
					<option value={space.id}>{space.name}</option>
				{/each}
			</select>
		</div>
		<div class="filter-category">
			<label class="visually-hidden" for="tag-filter">Tag</label>
			<select id="tag-filter" value={selectedTag} onchange={onTagChange} class="input wide">
				<option value="">All tags</option>
				{#each tags as tag (tag.tag)}
					<option value={tag.tag}>{tag.tag}</option>
				{/each}
			</select>
		</div>
		<label class="cluster cluster--tight">
			<input type="checkbox" checked={pinnedOnly} onchange={onPinnedChange} />
			Pinned
		</label>
		<button type="button" onclick={onCreateNote} disabled={isCreatingNote} class="btn btn-primary">
			New note
		</button>
		<button type="button" class="btn-text" aria-expanded={showTagTools} onclick={onToggleTags}>
			Tags
		</button>
		{#if hasActiveFilters}
			<button type="button" onclick={onClearFilters} class="btn-text">Clear</button>
		{/if}
	</div>

	{#if hasActiveFilters}
		<div class="cluster">
			<span class="card__label">Filtering by</span>
			{#if searchQuery}
				<span class="badge badge--primary">Search: "{searchQuery}"</span>
			{/if}
			{#if selectedSpace}
				<span class="badge badge--primary"
					>Space: {spaces.find((space) => space.id === selectedSpace)?.name ?? selectedSpace}</span
				>
			{/if}
			{#if selectedTag}
				<span class="badge badge--primary">Tag: {selectedTag}</span>
			{/if}
			{#if pinnedOnly}
				<span class="badge badge--primary">Pinned</span>
			{/if}
		</div>
	{/if}
</div>

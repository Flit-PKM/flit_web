<script lang="ts">
	import type { VaultRead, VaultTagCount } from '$lib/types/vault';

	let {
		searchQuery = '',
		selectedVault = '',
		selectedTag = '',
		pinnedOnly = false,
		vaults = [],
		tags = [],
		hasActiveFilters = false,
		isCreatingNote = false,
		showTagTools = false,
		onSearchInput,
		onVaultChange,
		onTagChange,
		onPinnedChange,
		onClearFilters,
		onToggleTags,
		onCreateNote
	}: {
		searchQuery?: string;
		selectedVault?: string;
		selectedTag?: string;
		pinnedOnly?: boolean;
		vaults?: VaultRead[];
		tags?: VaultTagCount[];
		hasActiveFilters?: boolean;
		isCreatingNote?: boolean;
		showTagTools?: boolean;
		onSearchInput: (event: Event) => void;
		onVaultChange: (event: Event) => void;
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
			<label class="visually-hidden" for="vault-filter">Vault</label>
			<select id="vault-filter" value={selectedVault} onchange={onVaultChange} class="input wide">
				<option value="">All vaults</option>
				{#each vaults as vault (vault.id)}
					<option value={vault.id}>{vault.name}</option>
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
			{#if selectedVault}
				<span class="badge badge--primary"
					>Vault: {vaults.find((vault) => vault.id === selectedVault)?.name ?? selectedVault}</span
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

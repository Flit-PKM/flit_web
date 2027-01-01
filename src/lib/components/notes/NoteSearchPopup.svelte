<script lang="ts">
	import type { SpaceSearchHit } from '$lib/types/space';

	let {
		open = false,
		query = '',
		results = [],
		loading = false,
		error = '',
		inputEl = $bindable(null as HTMLInputElement | null),
		onQueryChange,
		onSelect,
		onClose,
		onKeydown
	}: {
		open?: boolean;
		query?: string;
		results?: SpaceSearchHit[];
		loading?: boolean;
		error?: string;
		inputEl?: HTMLInputElement | null;
		onQueryChange: (value: string) => void;
		onSelect: (note: SpaceSearchHit) => void;
		onClose: () => void;
		onKeydown: (e: KeyboardEvent) => void;
	} = $props();
</script>

{#if open}
	<div
		class="modal-backdrop modal-backdrop--overlay"
		tabindex="-1"
		onkeydown={onKeydown}
		role="dialog"
		aria-modal="true"
		aria-labelledby="note-search-title"
		onclick={(e) => e.target === e.currentTarget && onClose()}
	>
		<div class="card dialog stack" role="document">
			<h2 id="note-search-title" class="section-title section-title--muted">Select note to link</h2>
			<input
				bind:this={inputEl}
				type="text"
				value={query}
				oninput={(e) => onQueryChange(e.currentTarget.value)}
				placeholder="Search notes…"
				class="input"
			/>
			{#if error}
				<p class="form-group__error" role="alert">{error}</p>
			{/if}
			<div class="surface surface--scroll stack stack--tight">
				{#if loading}
					<p class="card__empty">Loading…</p>
				{:else if results.length === 0}
					<p class="card__empty">{query.trim() ? 'No notes found.' : 'Type to search.'}</p>
				{:else}
					<ul class="list-plain stack stack--tight">
						{#each results as n (n.file_id)}
							<li>
								<button
									type="button"
									onclick={() => onSelect(n)}
									class="btn btn-secondary btn--start w-full"
								>
									<span>{n.title}</span>
									<span class="card__meta">{n.path}</span>
								</button>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
			<div class="cluster cluster--end">
				<button type="button" onclick={onClose} class="btn btn-secondary">Cancel</button>
			</div>
		</div>
	</div>
{/if}

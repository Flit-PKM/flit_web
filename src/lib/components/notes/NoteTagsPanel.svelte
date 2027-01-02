<script lang="ts">
	import { resolve } from '$app/paths';

	let {
		tags = [],
		availableTags = [],
		addTag = '',
		isSaving = false,
		editing = false,
		onAddTagChange,
		onAddTag,
		onRemoveTag
	}: {
		tags?: string[];
		availableTags?: string[];
		addTag?: string;
		isSaving?: boolean;
		editing?: boolean;
		onAddTagChange: (tag: string) => void;
		onAddTag: () => void;
		onRemoveTag: (tag: string) => void;
	} = $props();
</script>

<section class="note-detail__block" class:note-detail__block--editing={editing}>
	{#if editing}
		<h2 class="note-detail__block-title">Tags</h2>
	{/if}
	{#if tags.length > 0}
		<ul class="note-detail__tag-list">
			{#each tags as tag (tag)}
				<li class="note-detail__tag-row">
					<a
						href="{resolve('/notes')}?tag={encodeURIComponent(tag)}"
						class="note-detail__tag-row-main"
					>
						<span class="badge badge--primary">{tag}</span>
					</a>
					{#if editing}
						<button
							type="button"
							onclick={() => onRemoveTag(tag)}
							disabled={isSaving}
							class="btn btn-secondary btn--chip"
							title="Remove tag"
							aria-label="Remove tag"
						>
							×
						</button>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
	{#if editing}
		<div class="cluster cluster--start">
			<input
				class="input ch-40"
				list="note-tag-options"
				value={addTag}
				placeholder="Add tag…"
				disabled={isSaving}
				oninput={(e) => onAddTagChange(e.currentTarget.value)}
				onkeydown={(e) => e.key === 'Enter' && onAddTag()}
			/>
			<datalist id="note-tag-options">
				{#each availableTags as tag (tag)}
					<option value={tag}></option>
				{/each}
			</datalist>
			<button
				type="button"
				class="btn btn-secondary"
				disabled={isSaving || !addTag.trim()}
				onclick={onAddTag}
			>
				Add
			</button>
		</div>
	{/if}
</section>

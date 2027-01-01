<script lang="ts">
	import type { VaultTagCount } from '$lib/types/vault';

	let {
		open = false,
		tags = [],
		busy = false,
		error = '',
		onRename,
		onDelete
	}: {
		open?: boolean;
		tags?: VaultTagCount[];
		busy?: boolean;
		error?: string;
		onRename: (tag: string, name: string) => void;
		onDelete: (tag: string) => void;
	} = $props();

	let drafts = $state<Record<string, string>>({});

	function draftFor(tag: string): string {
		return drafts[tag] ?? tag;
	}
</script>

{#if open}
	<section class="card stack stack--tight mb-md" aria-label="Tag manager">
		<h2 class="section-title">Tags</h2>
		{#if error}
			<p class="form-group__error">{error}</p>
		{/if}
		{#if tags.length === 0}
			<p class="card__meta">No tags yet.</p>
		{:else}
			<ul class="list-plain stack stack--tight">
				{#each tags as item (item.tag)}
					<li class="cluster cluster--start">
						<input
							class="input"
							value={draftFor(item.tag)}
							oninput={(e) => (drafts = { ...drafts, [item.tag]: e.currentTarget.value })}
							aria-label={`Rename ${item.tag}`}
						/>
						<span class="card__meta">{item.count}</span>
						<button
							type="button"
							class="btn btn-secondary"
							disabled={busy || draftFor(item.tag).trim() === item.tag}
							onclick={() => onRename(item.tag, draftFor(item.tag))}
						>
							Rename
						</button>
						<button
							type="button"
							class="btn btn-danger"
							disabled={busy}
							onclick={() => onDelete(item.tag)}
						>
							Delete
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
{/if}

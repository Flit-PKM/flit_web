<script lang="ts">
	import { resolve } from '$app/paths';
	import { SvelteMap } from 'svelte/reactivity';
	import { RELATIONSHIP_TYPES, type RelationshipType, type SpaceLinkRead } from '$lib/types/space';
	import {
		formatRelationshipLabel,
		formatRelationshipType,
		mergeBacklinksAsRelated
	} from '$lib/utils/note-detail';
	import { wikiTarget } from '$lib/utils/frontmatter';

	export interface RelationshipRow {
		relType: string;
		label: string;
		target: string;
		fileId: string | null;
		editable: boolean;
		raw: string;
	}

	let {
		rows = [],
		backlinks = [],
		titles,
		addRelType = 'related' as RelationshipType,
		isSaving = false,
		editing = false,
		onAddRelTypeChange,
		onOpenSearch,
		onRemoveRelationship
	}: {
		rows?: RelationshipRow[];
		backlinks?: SpaceLinkRead[];
		titles: SvelteMap<string, string>;
		addRelType?: RelationshipType;
		isSaving?: boolean;
		editing?: boolean;
		onAddRelTypeChange: (type: RelationshipType) => void;
		onOpenSearch: () => void;
		onRemoveRelationship: (row: RelationshipRow) => void;
	} = $props();

	const displayRows = $derived(
		mergeBacklinksAsRelated(rows, backlinks, (link) => ({
			relType: 'related',
			label: formatRelationshipLabel('related'),
			target: titles.get(link.source_file_id) ?? link.raw_target,
			fileId: link.source_file_id,
			editable: false,
			raw: link.raw_target
		}))
	);

	const grouped = $derived.by(() => {
		const map = new SvelteMap<string, RelationshipRow[]>();
		for (const row of displayRows) {
			const list = map.get(row.relType) ?? [];
			list.push(row);
			map.set(row.relType, list);
		}
		return [...map.entries()];
	});
</script>

{#if editing || displayRows.length > 0}
	<section class={['note-detail__block', { 'note-detail__block--editing': editing }]}>
		{#if editing}
			<h2 class="note-detail__block-title">Relationships</h2>
		{/if}
		{#each grouped as [relType, items] (relType)}
			{#if items.length > 0}
				<div class="note-detail__meta-group">
					{#if editing}
						<p class="card__meta">{formatRelationshipLabel(relType)}</p>
					{:else}
						<p class="note-detail__block-title">{formatRelationshipLabel(relType)}</p>
					{/if}
					<ul class="note-detail__tag-list">
						{#each items as row (row.relType + row.raw + (row.fileId ?? ''))}
							<li class="note-detail__tag-row">
								{#if row.fileId}
									<a href={resolve(`/notes/${row.fileId}`)} class="note-detail__tag-row-main">
										{#if editing}
											<span class="badge badge--primary">{row.label}</span>
											<span class="note-detail__tag-row-label"
												>{titles.get(row.fileId) ?? wikiTarget(row.target)}</span
											>
										{:else}
											<span class="badge badge--primary"
												>{titles.get(row.fileId) ?? wikiTarget(row.target)}</span
											>
										{/if}
									</a>
								{:else}
									<span class="note-detail__tag-row-main">
										{#if editing}
											<span class="badge badge--primary">{row.label}</span>
											<span class="note-detail__tag-row-label">{wikiTarget(row.target)}</span>
										{:else}
											<span class="badge badge--primary">{wikiTarget(row.target)}</span>
										{/if}
									</span>
								{/if}
								{#if editing && row.editable}
									<button
										type="button"
										onclick={() => onRemoveRelationship(row)}
										disabled={isSaving}
										class="btn btn-secondary btn--chip"
										title="Remove relationship"
										aria-label="Remove relationship"
									>
										×
									</button>
								{/if}
							</li>
						{/each}
					</ul>
				</div>
			{/if}
		{/each}
		{#if editing}
			<div class="cluster cluster--start">
				<select
					value={addRelType}
					onchange={(e) => onAddRelTypeChange(e.currentTarget.value as RelationshipType)}
					class="input ch-40"
				>
					{#each RELATIONSHIP_TYPES as t (t)}
						<option value={t}>{formatRelationshipType(t)}</option>
					{/each}
				</select>
				<button type="button" onclick={onOpenSearch} disabled={isSaving} class="btn btn-secondary">
					Select note…
				</button>
			</div>
		{/if}
	</section>
{/if}

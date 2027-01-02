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

	const listId = 'note-tag-options';

	let pickerOpen = $state(false);
	let highlightIndex = $state(-1);

	const filteredTags = $derived.by(() => {
		const query = addTag.trim().toLowerCase();
		if (!query) return availableTags;
		return availableTags.filter((tag) => tag.toLowerCase().includes(query));
	});

	const showList = $derived(pickerOpen && filteredTags.length > 0);
	const activeIndex = $derived(
		highlightIndex < 0 || filteredTags.length === 0
			? -1
			: Math.min(highlightIndex, filteredTags.length - 1)
	);

	function openPicker() {
		pickerOpen = true;
		if (filteredTags.length > 0 && highlightIndex < 0) highlightIndex = 0;
	}

	function closePicker() {
		pickerOpen = false;
		highlightIndex = -1;
	}

	function selectTag(tag: string) {
		onAddTagChange(tag);
		onAddTag();
		closePicker();
	}

	function onInputKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			if (pickerOpen) {
				event.preventDefault();
				closePicker();
			}
			return;
		}

		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			if (!pickerOpen) {
				openPicker();
				return;
			}
			if (filteredTags.length === 0) return;
			if (event.key === 'ArrowDown') {
				highlightIndex = activeIndex < 0 ? 0 : (activeIndex + 1) % filteredTags.length;
			} else {
				highlightIndex = activeIndex <= 0 ? filteredTags.length - 1 : activeIndex - 1;
			}
			return;
		}

		if (event.key === 'Enter') {
			if (showList && activeIndex >= 0 && !addTag.trim()) {
				event.preventDefault();
				selectTag(filteredTags[activeIndex]);
				return;
			}
			onAddTag();
			closePicker();
		}
	}
</script>

{#if editing || tags.length > 0}
	<section class={['note-detail__block', { 'note-detail__block--editing': editing }]}>
		<h2 class="note-detail__block-title">Tags</h2>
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
				<div class="note-tag-picker">
					<input
						class="input ch-40"
						value={addTag}
						placeholder="Add tag…"
						disabled={isSaving}
						autocomplete="off"
						role="combobox"
						aria-expanded={showList}
						aria-controls={listId}
						aria-autocomplete="list"
						onfocus={openPicker}
						onclick={openPicker}
						onblur={closePicker}
						oninput={(e) => {
							onAddTagChange(e.currentTarget.value);
							pickerOpen = true;
							highlightIndex = 0;
						}}
						onkeydown={onInputKeydown}
					/>
					{#if showList}
						<ul id={listId} class="note-tag-picker__list" role="listbox">
							{#each filteredTags as tag, index (tag)}
								<li>
									<button
										type="button"
										role="option"
										tabindex="-1"
										class={[
											'note-tag-picker__option',
											index === activeIndex && 'note-tag-picker__option--active'
										]}
										aria-selected={index === activeIndex}
										onmousedown={(event) => event.preventDefault()}
										onclick={() => selectTag(tag)}
									>
										{tag}
									</button>
								</li>
							{/each}
						</ul>
					{/if}
				</div>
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
{/if}

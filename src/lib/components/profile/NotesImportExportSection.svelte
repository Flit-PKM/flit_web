<script lang="ts">
	import { onMount } from 'svelte';
	import { apiClient } from '$lib/api/client';
	import { confirmAction } from '$lib/stores/confirmDialog';
	import { captureApiError } from '$lib/utils/error-handler';
	import type { SpaceRead } from '$lib/types/space';

	let spaces = $state<SpaceRead[]>([]);
	let selectedSpace = $state('');
	let spaceImportFile = $state<File | null>(null);
	let spaceImportLoading = $state(false);
	let spaceImportError = $state('');
	let spaceImportSuccess = $state('');
	let spaceImportDragging = $state(false);
	let spaceImportInputEl = $state<HTMLInputElement | null>(null);
	let exportingSpaceId = $state<string | null>(null);
	let spaceExportError = $state('');

	onMount(() => {
		void apiClient
			.listSpaces()
			.then((rows) => {
				spaces = rows;
				selectedSpace = rows[0]?.id ?? '';
			})
			.catch((err) => {
				spaceImportError = captureApiError(err, { component: 'Profile', operation: 'listSpaces' });
			});
	});

	function setSpaceImportFile(file: File | null) {
		if (file && !file.name.toLowerCase().endsWith('.zip')) {
			spaceImportError = 'Please choose a .zip backup.';
			spaceImportFile = null;
			spaceImportSuccess = '';
			return;
		}
		spaceImportFile = file;
		spaceImportError = '';
		spaceImportSuccess = '';
	}

	async function handleImportMarkdownSpace() {
		if (!spaceImportFile) return;
		if (
			!(await confirmAction(
				'Import this ZIP? Notes from the archive will be added to the selected space.'
			))
		) {
			return;
		}
		spaceImportError = '';
		spaceImportSuccess = '';
		spaceImportLoading = true;
		try {
			let spaceId = selectedSpace;
			if (!spaceId) {
				const created = await apiClient.createSpace('Notes');
				spaceId = created.id;
				spaces = [...spaces, created];
				selectedSpace = spaceId;
			}
			const result = await apiClient.importSpace(spaceId, spaceImportFile);
			spaceImportSuccess = `Import complete: ${result.imported} note${result.imported === 1 ? '' : 's'}.`;
			setSpaceImportFile(null);
			if (spaceImportInputEl) spaceImportInputEl.value = '';
		} catch (err) {
			spaceImportError = captureApiError(err, {
				component: 'Profile',
				operation: 'importSpace'
			});
		} finally {
			spaceImportLoading = false;
		}
	}

	function zipName(spaceName: string): string {
		return `${spaceName.replace(/[/\\]/g, '-')}.zip`;
	}

	async function exportSpace(space: SpaceRead) {
		spaceExportError = '';
		exportingSpaceId = space.id;
		try {
			const blob = await apiClient.exportSpace(space.id);
			const url = URL.createObjectURL(blob);
			const link = document.createElement('a');
			link.href = url;
			link.download = zipName(space.name);
			link.click();
			URL.revokeObjectURL(url);
		} catch (err) {
			spaceExportError = captureApiError(err, {
				component: 'Profile',
				operation: 'exportSpace'
			});
		} finally {
			exportingSpaceId = null;
		}
	}
</script>

<div class="card">
	<h2>Import and export</h2>
	<p class="card__meta">
		Import an old Flit export ZIP into a space, or download a space as a ZIP.
	</p>

	{#if spaceExportError}
		<p class="form-group__error" role="alert">{spaceExportError}</p>
	{/if}
	{#if spaces.length > 0}
		<ul class="list-plain stack stack--tight">
			{#each spaces as space (space.id)}
				<li class="cluster cluster--between">
					<span>{space.name}</span>
					<button
						type="button"
						class="btn btn-secondary"
						disabled={exportingSpaceId != null}
						onclick={() => void exportSpace(space)}
					>
						{exportingSpaceId === space.id ? 'Exporting…' : 'Export'}
					</button>
				</li>
			{/each}
		</ul>
	{/if}

	{#if spaceImportError}
		<p class="form-group__error" role="alert">{spaceImportError}</p>
	{/if}
	{#if spaceImportSuccess}
		<p class="card__meta" role="status">{spaceImportSuccess}</p>
	{/if}

	{#if spaces.length > 0}
		<label class="card__label" for="import-space">Space</label>
		<select
			id="import-space"
			class="input"
			bind:value={selectedSpace}
			disabled={spaceImportLoading}
		>
			{#each spaces as space (space.id)}
				<option value={space.id}>{space.name}</option>
			{/each}
		</select>
	{/if}

	<input
		bind:this={spaceImportInputEl}
		id="space-import-file"
		type="file"
		accept=".zip,application/zip"
		disabled={spaceImportLoading}
		onchange={(event) => setSpaceImportFile(event.currentTarget.files?.[0] ?? null)}
		class="visually-hidden"
		tabindex="-1"
	/>

	<div
		class="surface surface--dashed surface--dropzone stack stack--tight stack--center"
		class:surface--dashed-active={spaceImportDragging}
		class:surface--dashed-solid={!!spaceImportFile}
		role="button"
		tabindex={spaceImportLoading ? -1 : 0}
		aria-disabled={spaceImportLoading}
		aria-label="Drop a ZIP file here, or press Enter to browse"
		onclick={() => spaceImportInputEl?.click()}
		onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && spaceImportInputEl?.click()}
		ondrop={(event) => {
			event.preventDefault();
			spaceImportDragging = false;
			const file = event.dataTransfer?.files?.[0];
			if (file) setSpaceImportFile(file);
		}}
		ondragover={(event) => {
			event.preventDefault();
			spaceImportDragging = true;
		}}
		ondragleave={(event) => {
			event.preventDefault();
			spaceImportDragging = false;
		}}
	>
		{#if spaceImportFile}
			<p class="card__label">{spaceImportFile.name}</p>
		{:else}
			<p class="card__label">{spaceImportDragging ? 'Drop to import' : 'Drag & drop a ZIP here'}</p>
			<p class="card__meta">or <span class="text-link">browse for a file</span></p>
		{/if}
	</div>

	<button
		type="button"
		class="btn btn-primary"
		disabled={spaceImportLoading || !spaceImportFile}
		onclick={handleImportMarkdownSpace}
	>
		{spaceImportLoading ? 'Importing…' : 'Import notes'}
	</button>
</div>

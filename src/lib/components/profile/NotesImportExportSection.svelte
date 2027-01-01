<script lang="ts">
	import { onMount } from 'svelte';
	import { apiClient } from '$lib/api/client';
	import { confirmAction } from '$lib/stores/confirmDialog';
	import { captureApiError } from '$lib/utils/error-handler';
	import type { VaultRead } from '$lib/types/vault';

	let vaults = $state<VaultRead[]>([]);
	let selectedVault = $state('');
	let vaultImportFile = $state<File | null>(null);
	let vaultImportLoading = $state(false);
	let vaultImportError = $state('');
	let vaultImportSuccess = $state('');
	let vaultImportDragging = $state(false);
	let vaultImportInputEl = $state<HTMLInputElement | null>(null);

	onMount(() => {
		void apiClient
			.listVaults()
			.then((rows) => {
				vaults = rows;
				selectedVault = rows[0]?.id ?? '';
			})
			.catch((err) => {
				vaultImportError = captureApiError(err, { component: 'Profile', operation: 'listVaults' });
			});
	});

	function setVaultImportFile(file: File | null) {
		if (file && !file.name.toLowerCase().endsWith('.zip')) {
			vaultImportError = 'Please choose a .zip backup.';
			vaultImportFile = null;
			vaultImportSuccess = '';
			return;
		}
		vaultImportFile = file;
		vaultImportError = '';
		vaultImportSuccess = '';
	}

	async function handleImportMarkdownVault() {
		if (!vaultImportFile) return;
		if (
			!(await confirmAction(
				'Import this ZIP? Notes from the archive will be added to the selected vault.'
			))
		) {
			return;
		}
		vaultImportError = '';
		vaultImportSuccess = '';
		vaultImportLoading = true;
		try {
			let vaultId = selectedVault;
			if (!vaultId) {
				const created = await apiClient.createVault('Notes');
				vaultId = created.id;
				vaults = [...vaults, created];
				selectedVault = vaultId;
			}
			const result = await apiClient.importVault(vaultId, vaultImportFile);
			vaultImportSuccess = `Import complete: ${result.imported} note${result.imported === 1 ? '' : 's'}.`;
			setVaultImportFile(null);
			if (vaultImportInputEl) vaultImportInputEl.value = '';
		} catch (err) {
			vaultImportError = captureApiError(err, {
				component: 'Profile',
				operation: 'importVault'
			});
		} finally {
			vaultImportLoading = false;
		}
	}
</script>

<div class="card">
	<h2>Import</h2>
	<p class="card__meta">Import an old Flit export ZIP into a vault.</p>

	{#if vaultImportError}
		<p class="form-group__error" role="alert">{vaultImportError}</p>
	{/if}
	{#if vaultImportSuccess}
		<p class="card__meta" role="status">{vaultImportSuccess}</p>
	{/if}

	{#if vaults.length > 0}
		<label class="card__label" for="import-vault">Vault</label>
		<select
			id="import-vault"
			class="input"
			bind:value={selectedVault}
			disabled={vaultImportLoading}
		>
			{#each vaults as vault (vault.id)}
				<option value={vault.id}>{vault.name}</option>
			{/each}
		</select>
	{/if}

	<input
		bind:this={vaultImportInputEl}
		id="vault-import-file"
		type="file"
		accept=".zip,application/zip"
		disabled={vaultImportLoading}
		onchange={(event) => setVaultImportFile(event.currentTarget.files?.[0] ?? null)}
		class="visually-hidden"
		tabindex="-1"
	/>

	<div
		class="surface surface--dashed surface--dropzone stack stack--tight stack--center"
		class:surface--dashed-active={vaultImportDragging}
		class:surface--dashed-solid={!!vaultImportFile}
		role="button"
		tabindex={vaultImportLoading ? -1 : 0}
		aria-disabled={vaultImportLoading}
		aria-label="Drop a ZIP file here, or press Enter to browse"
		onclick={() => vaultImportInputEl?.click()}
		onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && vaultImportInputEl?.click()}
		ondrop={(event) => {
			event.preventDefault();
			vaultImportDragging = false;
			const file = event.dataTransfer?.files?.[0];
			if (file) setVaultImportFile(file);
		}}
		ondragover={(event) => {
			event.preventDefault();
			vaultImportDragging = true;
		}}
		ondragleave={(event) => {
			event.preventDefault();
			vaultImportDragging = false;
		}}
	>
		{#if vaultImportFile}
			<p class="card__label">{vaultImportFile.name}</p>
		{:else}
			<p class="card__label">{vaultImportDragging ? 'Drop to import' : 'Drag & drop a ZIP here'}</p>
			<p class="card__meta">or <span class="text-link">browse for a file</span></p>
		{/if}
	</div>

	<button
		type="button"
		class="btn btn-primary"
		disabled={vaultImportLoading || !vaultImportFile}
		onclick={handleImportMarkdownVault}
	>
		{vaultImportLoading ? 'Importing…' : 'Import notes'}
	</button>
</div>

<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { apiClient, getMcpServerUrl } from '$lib/api/client';
	import { authActions, currentUser } from '$lib/stores/auth';
	import { confirmAction } from '$lib/stores/confirmDialog';
	import { shouldShowPaidUpgradeHint } from '$lib/utils/billing';
	import { captureApiError, isPaymentRequiredError } from '$lib/utils/error-handler';
	import { formatProfileDate } from '$lib/utils/profile';
	import type { ConnectedApp } from '$lib/types/connect';
	import type { SpaceRead } from '$lib/types/space';
	import {
		buildMcpAccessList,
		normalizeMcpApiKey,
		type McpAccessItem,
		type McpApiKey,
		type McpApiKeyScope,
		type McpConnection
	} from '$lib/types/mcp';

	type ActivePanel = 'none' | 'native-code' | 'mcp-create' | 'mcp-reveal';

	let connectedApps = $state<ConnectedApp[]>([]);
	let mcpConnections = $state<McpConnection[]>([]);
	let mcpApiKeys = $state<McpApiKey[]>([]);
	let spaces = $state<SpaceRead[]>([]);
	let listLoading = $state(true);
	let spacesError = $state('');
	let spaceGrantError = $state('');
	let savingSpaceGrant = $state<string | null>(null);
	let connectedAppsError = $state('');
	let mcpConnectionsError = $state('');
	let mcpApiKeysError = $state('');
	let revokeError = $state('');

	let activePanel = $state<ActivePanel>('none');

	// Native connect
	let connectCode = $state('');
	let connectCodeExpiresIn = $state<number | undefined>(undefined);
	let connectCodeLoading = $state(false);
	let connectCodeError = $state('');
	let connectCodeUpgrade = $state(false);
	let connectCodeCopied = $state(false);

	// MCP key create
	let mcpKeyName = $state('');
	let mcpKeyScope = $state<McpApiKeyScope>('read');
	let mcpCreateLoading = $state(false);
	let mcpCreateError = $state('');
	let mcpCreateUpgrade = $state(false);
	let revealedApiKey = $state('');
	let apiKeyCopied = $state(false);

	let revokingAppId = $state<number | null>(null);
	let revokingConnectionId = $state<number | null>(null);
	let revokingKeyId = $state<number | null>(null);

	let activeConnectedApps = $derived.by(() => connectedApps.filter((app) => app.is_active));
	let inactiveConnectedApps = $derived.by(() => connectedApps.filter((app) => !app.is_active));
	let mcpAccessItems = $derived.by(() => buildMcpAccessList(mcpConnections, mcpApiKeys));
	const mcpServerUrl = getMcpServerUrl();

	let billingConfigured = $state(false);
	let billingStatusLoaded = $state(false);
	let paidFeaturesGated = $derived(
		billingStatusLoaded && shouldShowPaidUpgradeHint(billingConfigured, $currentUser)
	);
	let paidActionsDisabled = $derived(!billingStatusLoaded || paidFeaturesGated);

	let showConnectionsHelp = $state(false);

	function closeConnectionsHelp() {
		showConnectionsHelp = false;
	}

	function handleConnectionsHelpKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') closeConnectionsHelp();
	}

	async function loadConnections() {
		listLoading = true;
		connectedAppsError = '';
		mcpConnectionsError = '';
		mcpApiKeysError = '';

		spacesError = '';
		spaceGrantError = '';

		const [appsResult, connectionsResult, keysResult, spacesResult] = await Promise.allSettled([
			apiClient.getConnectedApps(),
			apiClient.getMcpConnections(),
			apiClient.getMcpApiKeys(),
			apiClient.listSpaces()
		]);

		if (appsResult.status === 'fulfilled') {
			connectedApps = appsResult.value;
		} else {
			connectedAppsError = captureApiError(appsResult.reason, {
				component: 'ConnectedAppsSection',
				operation: 'loadConnectedApps'
			});
		}

		if (connectionsResult.status === 'fulfilled') {
			mcpConnections = connectionsResult.value;
		} else {
			mcpConnectionsError = captureApiError(connectionsResult.reason, {
				component: 'ConnectedAppsSection',
				operation: 'loadMcpConnections'
			});
		}

		if (keysResult.status === 'fulfilled') {
			mcpApiKeys = keysResult.value;
		} else {
			mcpApiKeysError = captureApiError(keysResult.reason, {
				component: 'ConnectedAppsSection',
				operation: 'loadMcpApiKeys'
			});
		}

		if (spacesResult.status === 'fulfilled') {
			spaces = spacesResult.value;
		} else {
			spacesError = captureApiError(spacesResult.reason, {
				component: 'ConnectedAppsSection',
				operation: 'listSpaces'
			});
		}

		listLoading = false;
	}

	function agentGrantKey(item: McpAccessItem): string {
		return item.kind === 'oauth' ? `oauth-${item.connection.id}` : `bearer-${item.key.id}`;
	}

	function agentSpaceIds(item: McpAccessItem): string[] {
		return item.kind === 'oauth' ? item.connection.space_ids : item.key.space_ids;
	}

	async function toggleAgentSpace(item: McpAccessItem, spaceId: string, allowed: boolean) {
		const grantKey = agentGrantKey(item);
		if (savingSpaceGrant != null) return;
		const current = agentSpaceIds(item);
		const next = allowed
			? current.includes(spaceId)
				? current
				: [...current, spaceId]
			: current.filter((id) => id !== spaceId);
		savingSpaceGrant = grantKey;
		spaceGrantError = '';
		try {
			const saved =
				item.kind === 'oauth'
					? await apiClient.updateMcpConnectionSpaces(item.connection.id, next)
					: await apiClient.updateMcpApiKeySpaces(item.key.id, next);
			if (item.kind === 'oauth') {
				mcpConnections = mcpConnections.map((connection) =>
					connection.id === item.connection.id ? { ...connection, space_ids: saved } : connection
				);
			} else {
				mcpApiKeys = mcpApiKeys.map((key) =>
					key.id === item.key.id ? { ...key, space_ids: saved } : key
				);
			}
		} catch (err) {
			spaceGrantError = captureApiError(err, {
				component: 'ConnectedAppsSection',
				operation: item.kind === 'oauth' ? 'updateMcpConnectionSpaces' : 'updateMcpApiKeySpaces'
			});
		} finally {
			savingSpaceGrant = null;
		}
	}

	async function loadPaidStatus() {
		billingStatusLoaded = false;
		try {
			const [plans] = await Promise.all([apiClient.getBillingPlans(), authActions.refreshUser()]);
			billingConfigured = plans.length > 0;
		} catch (err) {
			captureApiError(err, {
				component: 'ConnectedAppsSection',
				operation: 'loadBillingPlans'
			});
			billingConfigured = false;
		} finally {
			billingStatusLoaded = true;
		}
	}

	onMount(() => {
		void loadConnections();
		void loadPaidStatus();
	});

	function closePanels() {
		activePanel = 'none';
		connectCodeError = '';
		connectCodeUpgrade = false;
		mcpCreateError = '';
		mcpCreateUpgrade = false;
	}

	function openMcpCreate() {
		if (paidActionsDisabled) return;
		closePanels();
		activePanel = 'mcp-create';
		mcpKeyName = '';
		mcpKeyScope = 'read';
		revealedApiKey = '';
		apiKeyCopied = false;
	}

	async function handleConnectApp() {
		if (paidActionsDisabled) return;
		closePanels();
		connectCodeError = '';
		connectCodeUpgrade = false;
		connectCode = '';
		connectCodeExpiresIn = undefined;
		connectCodeCopied = false;
		connectCodeLoading = true;
		try {
			const res = await apiClient.requestConnectCode();
			connectCode = res.connection_code;
			connectCodeExpiresIn = res.expires_in;
			activePanel = 'native-code';
		} catch (err) {
			connectCodeError = captureApiError(err, {
				component: 'ConnectedAppsSection',
				operation: 'requestConnectCode'
			});
			connectCodeUpgrade = isPaymentRequiredError(err);
		} finally {
			connectCodeLoading = false;
		}
	}

	async function handleCopyCode() {
		if (!connectCode) return;
		connectCodeCopied = false;
		try {
			await navigator.clipboard.writeText(connectCode);
			connectCodeCopied = true;
			setTimeout(() => (connectCodeCopied = false), 2000);
		} catch {
			connectCodeError = 'Could not copy to clipboard.';
			connectCodeUpgrade = false;
		}
	}

	function handleCloseConnectCode() {
		connectCode = '';
		connectCodeExpiresIn = undefined;
		connectCodeError = '';
		connectCodeUpgrade = false;
		connectCodeCopied = false;
		activePanel = 'none';
	}

	async function handleRevokeConnectedApp(appId: number, label: string) {
		if (!(await confirmAction(`Revoke native app "${label}"? It will need to pair again.`))) {
			return;
		}
		revokeError = '';
		revokingAppId = appId;
		try {
			await apiClient.revokeConnectedApp(appId);
			connectedApps = connectedApps.filter((app) => app.id !== appId);
		} catch (err) {
			revokeError = captureApiError(err, {
				component: 'ConnectedAppsSection',
				operation: 'revokeConnectedApp',
				appId
			});
		} finally {
			revokingAppId = null;
		}
	}

	async function handleCreateMcpKey(event: Event) {
		event.preventDefault();
		const name = mcpKeyName.trim();
		if (!name) return;

		if (paidActionsDisabled) return;

		mcpCreateError = '';
		mcpCreateUpgrade = false;
		mcpCreateLoading = true;
		try {
			const created = await apiClient.createMcpApiKey({ name, scope: mcpKeyScope });
			revealedApiKey = created.api_key;
			const normalized = normalizeMcpApiKey(created, 0);
			if (normalized) {
				mcpApiKeys = [{ ...normalized, last_used_at: null }, ...mcpApiKeys];
			}
			mcpKeyName = '';
			activePanel = 'mcp-reveal';
		} catch (err) {
			mcpCreateError = captureApiError(err, {
				component: 'ConnectedAppsSection',
				operation: 'createMcpApiKey'
			});
			mcpCreateUpgrade = isPaymentRequiredError(err);
		} finally {
			mcpCreateLoading = false;
		}
	}

	async function handleCopyApiKey() {
		if (!revealedApiKey) return;
		apiKeyCopied = false;
		try {
			await navigator.clipboard.writeText(revealedApiKey);
			apiKeyCopied = true;
			setTimeout(() => (apiKeyCopied = false), 2000);
		} catch {
			mcpCreateError = 'Could not copy to clipboard.';
			mcpCreateUpgrade = false;
		}
	}

	function handleCloseApiKeyReveal() {
		revealedApiKey = '';
		apiKeyCopied = false;
		mcpCreateError = '';
		mcpCreateUpgrade = false;
		activePanel = 'none';
	}

	async function handleDeleteMcpKey(keyId: number, name: string) {
		if (!(await confirmAction(`Revoke Bearer token "${name}"? This cannot be undone.`))) {
			return;
		}
		revokeError = '';
		revokingKeyId = keyId;
		try {
			await apiClient.deleteMcpApiKey(keyId);
			mcpApiKeys = mcpApiKeys.filter((key) => key.id !== keyId);
		} catch (err) {
			revokeError = captureApiError(err, {
				component: 'ConnectedAppsSection',
				operation: 'deleteMcpApiKey',
				keyId
			});
		} finally {
			revokingKeyId = null;
		}
	}

	function getOAuthConnectionLabel(connection: McpConnection): string {
		return connection.client_name ?? connection.client_id ?? 'OAuth client';
	}

	async function handleDeleteMcpConnection(connectionId: number, label: string) {
		if (
			!(await confirmAction(
				`Revoke OAuth connection "${label}"? The client will need to authorize again.`
			))
		) {
			return;
		}
		revokeError = '';
		revokingConnectionId = connectionId;
		try {
			await apiClient.deleteMcpConnection(connectionId);
			mcpConnections = mcpConnections.filter((connection) => connection.id !== connectionId);
		} catch (err) {
			revokeError = captureApiError(err, {
				component: 'ConnectedAppsSection',
				operation: 'deleteMcpConnection',
				connectionId
			});
		} finally {
			revokingConnectionId = null;
		}
	}

	function formatLastUsed(at: string | null): string {
		if (!at) return 'Never used';
		return `Last used ${formatProfileDate(at)}`;
	}
</script>

{#snippet upgradeHint(message: string)}
	<p class="card__meta">
		{message}
		<a href={resolve('/billing')} class="text-link">Upgrade</a>
	</p>
{/snippet}

{#snippet paidFeatureError(message: string, upgrade: boolean)}
	<div class="alert alert--error" role="alert">
		<p class="alert__message">
			{message}
			{#if upgrade}
				<a href={resolve('/billing')} class="text-link">Upgrade</a>
			{/if}
		</p>
	</div>
{/snippet}

<div class="card">
	<div class="cluster cluster--between cluster--align-start mb-md">
		<div class="grow">
			<h2>Connected apps</h2>
			<p class="card__meta mt-xs">
				Pair a Flit app with a code, or connect MCP clients with OAuth or a Bearer token.
			</p>
		</div>
		<button
			type="button"
			class="btn btn--compact shrink-0"
			onclick={() => (showConnectionsHelp = true)}
			aria-label="Open connected apps help"
		>
			<svg class="icon_sm" viewBox="0 0 24 24" aria-hidden="true">
				<path
					d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
				/>
			</svg>
			Help
		</button>
	</div>

	{#if connectedAppsError || mcpConnectionsError || mcpApiKeysError || revokeError}
		<div class="alert alert--error" role="alert">
			<svg class="alert__icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
				<path
					fill-rule="evenodd"
					d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
					clip-rule="evenodd"
				/>
			</svg>
			<div class="alert__message stack stack--tight">
				{#if connectedAppsError}
					<p>{connectedAppsError}</p>
				{/if}
				{#if mcpConnectionsError}
					<p>{mcpConnectionsError}</p>
				{/if}
				{#if mcpApiKeysError}
					<p>{mcpApiKeysError}</p>
				{/if}
				{#if revokeError}
					<p>{revokeError}</p>
				{/if}
				{#if connectedAppsError || mcpConnectionsError || mcpApiKeysError}
					<button type="button" class="btn btn-secondary mt-sm" onclick={() => loadConnections()}>
						Retry
					</button>
				{/if}
			</div>
		</div>
	{/if}

	{#if listLoading}
		<div class="loading loading--muted">
			<span class="loading__spinner" aria-hidden="true">
				<svg viewBox="0 0 24 24">
					<circle class="loading__spinner-inner" cx="12" cy="12" r="10"></circle>
					<path
						class="loading__spinner-path"
						fill="currentColor"
						d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
					></path>
				</svg>
			</span>
			<span>Loading connections…</span>
		</div>
	{:else}
		<div class="stack stack--spacious">
			<section aria-labelledby="connections-native-heading">
				<h3 id="connections-native-heading" class="section-title section-title--sm">Native apps</h3>
				{#if activeConnectedApps.length > 0 || inactiveConnectedApps.length > 0}
					<ul class="stack stack--tight list-plain">
						{#each activeConnectedApps as app, index (`native-${app.id}-${index}`)}
							<li class="surface surface--inset cluster cluster--between cluster--align-start">
								<div class="stack stack--tight grow">
									<p class="card__label">{app.app_name || app.device_name}</p>
									<p class="card__meta">
										{app.device_name}
										{#if app.platform}
											<span aria-hidden="true">•</span>
											{app.platform}
										{/if}
									</p>
									<p class="card__meta">
										Connected {formatProfileDate(app.created_at)}
									</p>
								</div>
								<div class="stack stack--tight stack--end shrink-0">
									<span class="badge badge--positive">Active</span>
									<button
										type="button"
										class="btn btn--compact"
										onclick={() =>
											handleRevokeConnectedApp(app.id, app.app_name || app.device_name)}
										disabled={revokingAppId === app.id}
										aria-label={`Revoke ${app.app_name || app.device_name}`}
									>
										{#if revokingAppId === app.id}
											Revoking…
										{:else}
											Revoke
										{/if}
									</button>
								</div>
							</li>
						{/each}
					</ul>
					{#if inactiveConnectedApps.length > 0}
						<details class="disclosure mt-sm">
							<summary class="card__meta">
								Inactive devices ({inactiveConnectedApps.length})
							</summary>
							<ul class="stack stack--tight list-plain mt-sm">
								{#each inactiveConnectedApps as app, index (`native-inactive-${app.id}-${index}`)}
									<li class="surface surface--inset cluster cluster--between cluster--align-start">
										<div class="stack stack--tight grow">
											<p class="card__label">{app.app_name || app.device_name}</p>
											<p class="card__meta">
												{app.device_name}
												{#if app.platform}
													<span aria-hidden="true">•</span>
													{app.platform}
												{/if}
											</p>
											<p class="card__meta">
												Connected {formatProfileDate(app.created_at)}
											</p>
										</div>
										<div class="stack stack--tight stack--end shrink-0">
											<span class="badge badge--muted">Inactive</span>
										</div>
									</li>
								{/each}
							</ul>
						</details>
					{/if}
				{:else}
					<p class="card__meta">No native apps connected.</p>
				{/if}
			</section>

			{#if activePanel === 'none'}
				<div class="mt-xs stack stack--tight">
					{#if paidFeaturesGated}
						{@render upgradeHint('App sync needs Flit Core.')}
					{/if}
					<button
						type="button"
						class="btn btn-primary"
						onclick={() => void handleConnectApp()}
						disabled={connectCodeLoading || paidActionsDisabled}
						aria-label="Connect a native app with a pairing code"
					>
						{#if connectCodeLoading}
							Requesting…
						{:else}
							+ Connect Native App
						{/if}
					</button>
				</div>
			{/if}

			<section aria-labelledby="connections-mcp-access-heading">
				<h3 id="connections-mcp-access-heading" class="section-title section-title--sm">
					MCP Access
				</h3>
				<p class="card__meta mt-xs">
					Connect MCP-compatible agents and tools to your notes using this server URL. Authenticate
					with OAuth when your tool supports it, or create a Bearer token below.
				</p>
				{#if paidFeaturesGated}
					{@render upgradeHint('Agent connections need Flit Core.')}
				{/if}
				<p class="mb-md">
					<code class="code-inline">{mcpServerUrl}</code>
				</p>
				{#if spacesError}
					<p class="form-group__error" role="alert">{spacesError}</p>
				{/if}
				{#if spaceGrantError}
					<p class="form-group__error" role="alert">{spaceGrantError}</p>
				{/if}
				{#if mcpAccessItems.length > 0}
					<ul class="stack stack--tight list-plain">
						{#each mcpAccessItems as item, index (item.kind === 'oauth' ? `oauth-${item.connection.id}-${index}` : `bearer-${item.key.id}-${index}`)}
							<li class="surface surface--inset cluster cluster--between cluster--align-start">
								<div class="stack stack--tight grow">
									{#if item.kind === 'oauth'}
										{@const label = getOAuthConnectionLabel(item.connection)}
										<p class="card__label">{label}</p>
										<p class="card__meta">Scope: {item.connection.scopes}</p>
										<p class="card__meta">
											Connected {formatProfileDate(item.connection.created_at)} · Expires {formatProfileDate(
												item.connection.expires_at
											)}
										</p>
									{:else}
										<p class="card__label">{item.key.name}</p>
										<p class="card__meta">{item.key.key_prefix}…</p>
										<p class="card__meta">Scope: {item.key.scopes}</p>
										<p class="card__meta">
											Created {formatProfileDate(item.key.created_at)} · {formatLastUsed(
												item.key.last_used_at
											)}
										</p>
									{/if}
									{#if spaces.length > 0}
										<p class="card__label">Allowed spaces</p>
										<div class="cluster cluster--tight">
											{#each spaces as space (space.id)}
												<label class="cluster cluster--tight">
													<input
														type="checkbox"
														checked={agentSpaceIds(item).includes(space.id)}
														disabled={savingSpaceGrant != null}
														onchange={(event) =>
															void toggleAgentSpace(item, space.id, event.currentTarget.checked)}
													/>
													{space.name}
												</label>
											{/each}
										</div>
									{:else if !spacesError}
										<p class="card__meta">No spaces yet.</p>
									{/if}
								</div>
								<div class="stack stack--tight stack--end shrink-0">
									<span
										class="badge {item.kind === 'oauth' ? 'badge--positive' : 'badge--muted'}"
										role="status"
									>
										{item.kind === 'oauth' ? 'OAuth' : 'Bearer'}
									</span>
									{#if item.kind === 'oauth'}
										{@const label = getOAuthConnectionLabel(item.connection)}
										<button
											type="button"
											class="btn btn--compact"
											onclick={() => handleDeleteMcpConnection(item.connection.id, label)}
											disabled={revokingConnectionId === item.connection.id}
											aria-label={`Revoke OAuth connection ${label}`}
										>
											{#if revokingConnectionId === item.connection.id}
												Revoking…
											{:else}
												Revoke
											{/if}
										</button>
									{:else}
										<button
											type="button"
											class="btn btn--compact"
											onclick={() => handleDeleteMcpKey(item.key.id, item.key.name)}
											disabled={revokingKeyId === item.key.id}
											aria-label={`Revoke Bearer token ${item.key.name}`}
										>
											{#if revokingKeyId === item.key.id}
												Revoking…
											{:else}
												Revoke token
											{/if}
										</button>
									{/if}
								</div>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="card__meta">No MCP access yet.</p>
				{/if}
			</section>
		</div>
	{/if}

	{#if activePanel === 'native-code' && connectCode}
		<div
			class="surface surface--panel stack stack--roomy"
			role="region"
			aria-label="Connection code"
		>
			{#if connectCodeError}
				{@render paidFeatureError(connectCodeError, connectCodeUpgrade)}
			{/if}
			<p class="card__meta">Enter this code in the native app you want to connect to Flit Core.</p>
			<div class="surface surface--secret" aria-label="Connection code">{connectCode}</div>
			{#if connectCodeExpiresIn != null && connectCodeExpiresIn > 0}
				{@const minutes = Math.ceil(connectCodeExpiresIn / 60)}
				<p class="card__meta">
					This code expires in {minutes} minute{minutes === 1 ? '' : 's'}.
				</p>
			{/if}
			<div class="cluster cluster--center">
				<button
					type="button"
					class="btn"
					onclick={handleCopyCode}
					aria-label="Copy connection code"
				>
					{connectCodeCopied ? 'Copied!' : 'Copy'}
				</button>
				<button
					type="button"
					class="btn"
					onclick={handleConnectApp}
					disabled={connectCodeLoading || paidActionsDisabled}
					aria-label="Get new connection code"
				>
					Get new code
				</button>
				<button
					type="button"
					class="btn btn-primary"
					onclick={handleCloseConnectCode}
					aria-label="Close connection code"
				>
					Close
				</button>
			</div>
		</div>
	{:else if activePanel === 'mcp-reveal' && revealedApiKey}
		<div
			class="surface surface--panel stack stack--roomy"
			role="region"
			aria-label="New Bearer token"
		>
			<p class="card__meta">
				Copy this Bearer token now. It will not be shown again - only the prefix is stored.
			</p>
			<div class="surface surface--secret" aria-label="Bearer token">{revealedApiKey}</div>
			<div class="cluster cluster--center">
				<button type="button" class="btn" onclick={handleCopyApiKey} aria-label="Copy Bearer token">
					{apiKeyCopied ? 'Copied!' : 'Copy'}
				</button>
				<button type="button" class="btn btn-primary" onclick={handleCloseApiKeyReveal}>
					Close
				</button>
			</div>
		</div>
	{:else if activePanel === 'mcp-create'}
		<div
			class="surface surface--panel stack stack--roomy"
			role="region"
			aria-label="Create Bearer token"
		>
			<form class="stack" onsubmit={handleCreateMcpKey}>
				<div class="form-group">
					<label for="mcp-key-name">Key name</label>
					<input
						id="mcp-key-name"
						type="text"
						class="input wide"
						placeholder="e.g. Cursor, Claude Desktop"
						bind:value={mcpKeyName}
						disabled={mcpCreateLoading}
						required
						maxlength="255"
					/>
				</div>
				<div class="form-group">
					<span id="mcp-key-scope-label" class="card__label">Access</span>
					<div class="grid-pair" role="radiogroup" aria-labelledby="mcp-key-scope-label">
						<label
							class="radio-card"
							class:radio-card--selected={mcpKeyScope === 'read'}
							for="mcp-key-scope-read"
						>
							<input
								id="mcp-key-scope-read"
								type="radio"
								name="mcp-key-scope"
								value="read"
								bind:group={mcpKeyScope}
								disabled={mcpCreateLoading}
							/>
							<div class="radio-card__content">
								<span class="radio-card__title">Read only</span>
								<p class="muted">List and read notes, tags, and relationships</p>
							</div>
						</label>
						<label
							class="radio-card"
							class:radio-card--selected={mcpKeyScope === 'read write'}
							for="mcp-key-scope-write"
						>
							<input
								id="mcp-key-scope-write"
								type="radio"
								name="mcp-key-scope"
								value="read write"
								bind:group={mcpKeyScope}
								disabled={mcpCreateLoading}
							/>
							<div class="radio-card__content">
								<span class="radio-card__title">Read &amp; write</span>
								<p class="muted">Create, update, and delete via MCP</p>
							</div>
						</label>
					</div>
				</div>
				{#if mcpCreateError}
					{@render paidFeatureError(mcpCreateError, mcpCreateUpgrade)}
				{/if}
				<div class="cluster cluster--center">
					<button
						type="submit"
						class="btn btn-primary"
						disabled={mcpCreateLoading || !mcpKeyName.trim() || paidActionsDisabled}
					>
						{#if mcpCreateLoading}
							Creating…
						{:else}
							Create Bearer token
						{/if}
					</button>
					<button
						type="button"
						class="btn"
						disabled={mcpCreateLoading}
						onclick={() => (activePanel = 'none')}
					>
						Cancel
					</button>
				</div>
			</form>
		</div>
	{/if}

	{#if connectCodeError && activePanel === 'none'}
		<div class="mt-sm">
			{@render paidFeatureError(connectCodeError, connectCodeUpgrade)}
		</div>
	{/if}

	{#if activePanel === 'none'}
		<div class="cluster mt-md">
			<button
				type="button"
				class="btn btn-secondary"
				onclick={openMcpCreate}
				disabled={connectCodeLoading || paidActionsDisabled}
				aria-label="Create an MCP Bearer token"
			>
				+ Request Bearer Token
			</button>
		</div>
	{/if}
</div>

{#if showConnectionsHelp}
	<div
		class="modal-backdrop modal-backdrop--overlay"
		tabindex="-1"
		role="dialog"
		aria-modal="true"
		aria-labelledby="connected-apps-help-title"
		onkeydown={handleConnectionsHelpKeydown}
		onclick={(e) => e.target === e.currentTarget && closeConnectionsHelp()}
	>
		<div class="card dialog dialog--wide dialog--tall stack" role="document">
			<div class="cluster cluster--between">
				<h2 id="connected-apps-help-title" class="section-title section-title--muted">
					Connected apps help
				</h2>
				<button
					type="button"
					class="btn btn--compact"
					onclick={closeConnectionsHelp}
					aria-label="Close help"
				>
					Close
				</button>
			</div>

			<div class="stack stack--spacious">
				<section>
					<h3 class="section-title section-title--sm">Native apps</h3>
					<ul class="list">
						<li>
							Click <code>+ Connect Native App</code> to generate a short-lived pairing code.
						</li>
						<li>
							The code expires after a short time. If it expires, click <code
								>+ Connect Native App</code
							> again.
						</li>
						<li>Enter the code in the native app you want to connect to Flit Core.</li>
						<li>The connected device then shows up in this section.</li>
						<li>
							To disconnect later, use <code>Revoke</code>. You will need to pair again to connect
							that device.
						</li>
					</ul>
				</section>

				<section>
					<h3 class="section-title section-title--sm">MCP with OAuth flow</h3>
					<ul class="list">
						<li>MCP endpoints are hosted under <code>{mcpServerUrl}</code>.</li>
						<li>
							Authorize your mcp tool and choose the scope you need: <code>read</code> or
							<code>read &amp; write</code>.
						</li>
						<li>After login and consent, your MCP tool can connect to Flit Core.</li>
						<li>
							OAuth connections appear in the MCP Access list. Use <code>Revoke</code> to disconnect a
							tool; it will need to authorize again.
						</li>
					</ul>
				</section>

				<section>
					<h3 class="section-title section-title--sm">MCP with Bearer tokens</h3>
					<ul class="list">
						<li>
							Click <code>+ Request Bearer Token</code> and choose the scope you need:
							<code>read</code> or <code>read &amp; write</code>.
						</li>
						<li>
							After creating a Bearer token, copy it immediately. Flit only shows the full token
							details once.
						</li>
						<li>Enter the copied Bearer token details into the tool that requested them.</li>
						<li>To remove access, revoke the Bearer token from this page.</li>
					</ul>
				</section>
			</div>

			<div class="cluster cluster--end mt-md">
				<button type="button" class="btn btn-primary" onclick={closeConnectionsHelp}>Got it</button>
			</div>
		</div>
	</div>
{/if}

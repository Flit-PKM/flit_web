<script lang="ts">
	interface Props {
		guestMode?: boolean;
		isCurrent?: boolean;
		hasActiveSubscription?: boolean;
		disabled?: boolean;
		onselect?: () => void;
	}

	let {
		guestMode = false,
		isCurrent = false,
		hasActiveSubscription = false,
		disabled = false,
		onselect
	}: Props = $props();

	let isInteractive = $derived(guestMode);
	let showCta = $derived(guestMode);
</script>

{#if isInteractive}
	<button
		type="button"
		class="plan-card plan-card--free"
		{disabled}
		onclick={() => onselect?.()}
		aria-label="Choose Free plan – create an account"
	>
		{@render cardInner()}
		{#if showCta}
			<span class="btn btn-primary">Get started free</span>
		{/if}
	</button>
{:else}
	<div
		class="plan-card plan-card--free {isCurrent ? 'plan-card--current' : ''} {hasActiveSubscription
			? 'plan-card--muted'
			: ''}"
		role="article"
		aria-current={isCurrent ? 'true' : undefined}
	>
		{@render cardInner()}
	</div>
{/if}

{#snippet cardInner()}
	{#if isCurrent}
		<span class="badge">Current plan</span>
	{/if}
	<div class="cluster cluster--between w-full">
		<h3>Free</h3>
		<p class="heavy">$0</p>
	</div>
	<p class="muted">Notes in the browser. Upgrade for sync, encryption, and MCP access.</p>
{/snippet}

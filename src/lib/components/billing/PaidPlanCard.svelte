<script lang="ts">
	import {
		CORE_PLAN_FEATURES,
		formatPlanPrice,
		getPlanDiscountNote,
		getPlanDisplaySubtitle,
		getPlanDisplayTitle,
		isAnnualPlan
	} from '$lib/utils/billing';
	import type { PlanDetailResponse } from '$lib/types/billing';
	import LoadingSpinner from '$lib/components/LoadingSpinner.svelte';

	interface Props {
		plan: PlanDetailResponse;
		variant?: 'subscribe' | 'manage';
		guestMode?: boolean;
		isCurrent?: boolean;
		loading?: boolean;
		loadingLabel?: string;
		disabled?: boolean;
		onclick?: () => void;
	}

	let {
		plan,
		variant = 'subscribe',
		guestMode = false,
		isCurrent = false,
		loading = false,
		loadingLabel = 'Redirecting…',
		disabled = false,
		onclick
	}: Props = $props();

	const isAnnual = $derived(isAnnualPlan(plan));
	const discountNote = $derived(getPlanDiscountNote(plan));
	const ctaLabel = $derived(
		variant === 'manage' ? 'Manage subscription' : guestMode ? 'Choose plan' : 'Subscribe'
	);
</script>

<button
	type="button"
	class={['plan-card', { 'plan-card--annual': isAnnual, 'plan-card--current': isCurrent }]}
	{disabled}
	{onclick}
	aria-current={isCurrent ? 'true' : undefined}
	aria-label="{getPlanDisplayTitle(plan)} plan – {variant === 'manage'
		? 'manage subscription'
		: guestMode
			? 'sign up'
			: 'go to checkout'}"
>
	{#if isAnnual}
		<span class="muted">15% Discount</span>
	{/if}
	{#if isCurrent}
		<span class="badge">Current plan</span>
	{/if}
	<div class="cluster cluster--between w-full">
		<div class="stack stack--tight">
			<h3>{getPlanDisplayTitle(plan)}</h3>
			<p class="muted">{getPlanDisplaySubtitle(plan)}</p>
		</div>
		<p class="heavy">{formatPlanPrice(plan.price)}</p>
	</div>
	<div class="stack stack--tight">
		<p class="card__label">Included:</p>
		<ul>
			{#each CORE_PLAN_FEATURES as feature (feature)}
				<li>{feature}</li>
			{/each}
		</ul>
		{#if discountNote}
			<p class="plan-card__discount">{discountNote}</p>
		{/if}
	</div>
	<span class="btn btn-primary">
		{#if loading}
			<LoadingSpinner />
			{loadingLabel}
		{:else}
			{ctaLabel}
		{/if}
	</span>
</button>

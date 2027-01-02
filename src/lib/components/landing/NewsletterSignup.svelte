<script lang="ts">
	import { onMount } from 'svelte';
	import { apiClient } from '$lib/api/client';

	const TURNSTILE_WIDGET_ID = 'newsletter-turnstile';
	const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY || '0x4AAAAAACWncPZW1kU5S-fO';

	let email = $state('');
	let submitDisabled = $state(true);
	let errorMessage = $state('');
	let showThanks = $state(false);
	let lastFocusEl: HTMLElement | null = null;
	let closeBtn = $state<HTMLButtonElement | null>(null);

	function setSubmitDisabled(disabled: boolean) {
		submitDisabled = disabled;
	}

	onMount(() => {
		const win = window as Window & {
			onTurnstileSuccess?: () => void;
			onTurnstileError?: (code?: string) => void;
		};
		win.onTurnstileSuccess = () => setSubmitDisabled(false);
		win.onTurnstileError = () => setSubmitDisabled(true);

		const existing = document.querySelector('script[data-newsletter-turnstile]');
		if (!existing) {
			const script = document.createElement('script');
			script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
			script.async = true;
			script.defer = true;
			script.dataset.newsletterTurnstile = 'true';
			document.head.appendChild(script);
		}

		return () => {
			delete win.onTurnstileSuccess;
			delete win.onTurnstileError;
		};
	});

	function openThanks() {
		lastFocusEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		showThanks = true;
		queueMicrotask(() => closeBtn?.focus());
	}

	function closeThanks() {
		showThanks = false;
		lastFocusEl?.focus();
		lastFocusEl = null;
	}

	function onThanksKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			closeThanks();
		}
	}

	async function onSubmit(event: Event) {
		event.preventDefault();
		errorMessage = '';
		const trimmed = email.trim();
		if (!trimmed) {
			errorMessage = 'Please enter your email.';
			return;
		}
		const token =
			document.querySelector<HTMLInputElement>('input[name="cf-turnstile-response"]')?.value ??
			null;
		submitDisabled = true;
		try {
			await apiClient.subscribeNewsletter(trimmed, token);
			openThanks();
			email = '';
			if (typeof turnstile !== 'undefined' && turnstile.reset) {
				turnstile.reset(TURNSTILE_WIDGET_ID);
			}
			submitDisabled = true;
		} catch (err) {
			errorMessage = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
			submitDisabled = false;
		}
	}
</script>

<div class="card attention newsletter-cta">
	<div>
		<h3>Stay in the know on Flit's latest updates and features</h3>
		<form class="newsletter-form" id="newsletter-form-secondary" onsubmit={onSubmit}>
			<div class="newsletter-form-fields">
				<input
					id="newsletter-email-secondary"
					type="email"
					name="email"
					placeholder="Enter your email"
					autocomplete="email"
					required
					bind:value={email}
				/>
				<button type="submit" disabled={submitDisabled}>Subscribe</button>
			</div>
			<div
				id="newsletter-turnstile-host"
				class="cf-turnstile"
				data-sitekey={siteKey}
				data-theme="auto"
				data-size="compact"
				data-action="newsletter_signup"
				data-callback="onTurnstileSuccess"
				data-error-callback="onTurnstileError"
				data-widget-id="newsletter-turnstile"
			></div>
			{#if errorMessage}
				<p class="form-error subscription-error" aria-live="polite">{errorMessage}</p>
			{/if}
		</form>
	</div>
</div>

{#if showThanks}
	<div
		id="thank-you-popup"
		class="popup-overlay"
		aria-modal="true"
		aria-labelledby="popup-title"
		role="dialog"
		tabindex="-1"
		onkeydown={onThanksKeydown}
		onclick={(event) => event.target === event.currentTarget && closeThanks()}
	>
		<div class="popup-card">
			<h2 id="popup-title">Thank you</h2>
			<p>You're on the list.</p>
			<button type="button" class="popup-close" bind:this={closeBtn} onclick={closeThanks}
				>OK</button
			>
		</div>
	</div>
{/if}

<script lang="ts">
	import '../../css/landing.css';
	import { resolve } from '$app/paths';
	import { page } from '$app/stores';
	import { isAuthenticated } from '$lib/stores/auth';

	let { children } = $props();
	const isProd = import.meta.env.MODE === 'production';

	function current(path: string): 'page' | undefined {
		return $page.url.pathname === path ? 'page' : undefined;
	}
</script>

<svelte:head>
	{#if isProd}
		<script
			defer
			src="https://analytics.bmd-studios.com/script.js"
			data-website-id="a2c2a395-85ef-4245-b680-4bc920056956"
		></script>
	{/if}
</svelte:head>

<div class="twinkling-nodes-background">
	<div class="layer1"></div>
	<div class="layer2"></div>
	<div class="top-bar">
		<a class="top-bar-brand" href={resolve('/')}>
			<img src="/static/images/flit_app_logo.svg" alt="Flit logo" />
			Flit
		</a>
		<nav class="top-bar-nav" aria-label="Primary">
			<a href={resolve('/features')} aria-current={current('/features')}>Features</a>
			<a href={resolve('/about')} aria-current={current('/about')}>About</a>
		</nav>
		<span class="top-bar-actions">
			{#if $isAuthenticated}
				<a href={resolve('/notes')} data-sveltekit-reload>Notes</a>
			{:else}
				<a href={resolve('/login')} data-sveltekit-reload>Sign in</a>
				<a href="{resolve('/login')}?mode=register" data-sveltekit-reload>Start free</a>
			{/if}
		</span>
	</div>

	{@render children()}

	<div class="footer">
		<nav class="footer-nav" aria-label="Footer">
			<a href={resolve('/')} aria-current={current('/')}>Home</a>
			<a href={resolve('/features')} aria-current={current('/features')}>Features</a>
			<a href={resolve('/about')} aria-current={current('/about')}>About</a>
			<a
				href="https://play.google.com/store/apps/details?id=com.bmdstudios.flit"
				target="_blank"
				rel="noopener">Android App</a
			>
		</nav>
		<p>Flit — Shared spaces for you and your agents.</p>
		<p>
			Flit-PKM and all related apps are brought to you by <a href="https://bmd-studios.com"
				>BMD-Studios</a
			>
		</p>
		<p>
			"But seek first the kingdom of God and His righteousness, and all these things shall be added
			to you." - Matthew 6:33
		</p>
	</div>
</div>

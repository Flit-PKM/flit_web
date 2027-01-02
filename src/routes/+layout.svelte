<script lang="ts">
	import { onMount } from 'svelte';
	import { browser } from '$app/environment';
	import { authActions, currentUser } from '$lib/stores/auth';
	import { pendingColorScheme } from '$lib/stores/theme';
	import { initializeLogging } from '$lib/utils/log-config';
	import ConfirmDialog from '$lib/components/ConfirmDialog.svelte';

	let { children } = $props();

	onMount(() => {
		initializeLogging();
		authActions.initialize();
	});

	$effect(() => {
		if (!browser) return;

		const scheme = $pendingColorScheme ?? $currentUser?.color_scheme ?? 'default';
		const effective =
			scheme === 'light' || scheme === 'dark'
				? scheme
				: window.matchMedia('(prefers-color-scheme: dark)').matches
					? 'dark'
					: 'light';

		document.documentElement.setAttribute('data-color-scheme', effective);

		if (scheme !== 'light' && scheme !== 'dark') {
			const mq = window.matchMedia('(prefers-color-scheme: dark)');
			const listener = () => {
				document.documentElement.setAttribute('data-color-scheme', mq.matches ? 'dark' : 'light');
			};
			mq.addEventListener('change', listener);
			return () => mq.removeEventListener('change', listener);
		}
	});
</script>

{@render children()}
<ConfirmDialog />

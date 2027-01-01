<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/stores';
	import { isAuthenticated } from '$lib/stores/auth';
	import { parseRootRedirectTarget } from '$lib/utils/navigation';
	import JsonLd from '$lib/components/JsonLd.svelte';
	import LandingHead from '$lib/components/landing/LandingHead.svelte';
	import NewsletterSignup from '$lib/components/landing/NewsletterSignup.svelte';
	import {
		LANDING_HOME_DESCRIPTION,
		LANDING_OG_DESCRIPTION,
		LANDING_TITLE,
		landingHomeGraph
	} from '$lib/landing/schema';

	$effect(() => {
		const params = $page.url.searchParams;
		if (params.get('subscription_id') && params.get('status')) {
			goto((resolve('/billing') + $page.url.search) as Parameters<typeof goto>[0]);
			return;
		}
		if ($isAuthenticated) {
			goto(resolve('/notes'));
			return;
		}
		const target = parseRootRedirectTarget(false, params.get('redirect'));
		if (target) goto(target as Parameters<typeof goto>[0]);
	});
</script>

<LandingHead
	title={LANDING_TITLE}
	description={LANDING_HOME_DESCRIPTION}
	keywords="note taking app, personal knowledge management, pkm, voice transcription, bi-directional relationships, second brain, secure, private, encrypted, sync, backup, import, export"
	ogTitle="Flit - Personal Note Taking & Knowledge Management"
	ogDescription={LANDING_OG_DESCRIPTION}
	canonical="https://flit-pkm.com/"
/>
<JsonLd data={landingHomeGraph()} />

<div class="hero-container">
	<div class="hero">
		<h1>Build your Second Brain</h1>
		<p class="muted">Organize your Mind, your Life, and your Knowledge.</p>
		<h2>Personal. Private. Powerful.</h2>
	</div>
</div>
<div class="card attention landing-cta">
	<div>
		<h3>Get started with Flit</h3>
		<br />
		<span class="top-bar-actions landing-cta__actions">
			<a href={resolve('/login')}>Log In</a>
			<span class="landing-cta__or"> or </span>
			<a href="{resolve('/login')}?mode=register">Sign Up</a>
		</span>
	</div>
</div>
<div class="main">
	<div class="main-prose">
		<h2>Flit - Personal Note Taking and Knowledge Management</h2>
		<p>
			Flit is a clean, focused Note Taking and Personal Knowledge Management app; built to help you
			capture ideas quickly and keep them perfectly organized for the long term.
		</p>
		<p>
			Whether you're jotting down meeting notes, transcribing a voice memo, or slowly growing your
			personal knowledge base; Flit makes the entire process simple, fast and dependable.
		</p>
		<p>
			Flit is designed for people who want a straightforward, trustworthy tool that simply works. No
			clutter, no tracking, no data-sharing; just fast note-taking, smart organization, and reliable
			access everywhere.
		</p>
	</div>
	<div class="card">
		<div><img src="/static/images/flit_app_logo.svg" alt="Flit web app logo" /></div>
		<div>
			<h2>Flit - Web</h2>
			<h3 class="muted">Build your second brain</h3>
			<p>Flit Web App</p>
			<ul>
				<li>Refine your notes and build your knowledge base.</li>
				<li>Explore the knowledge graph and discover hidden insights.</li>
				<li>Private and Secure, with database encryption.</li>
				<li>Full Import & Export; no Lock-In.</li>
			</ul>
			<br />
			<div>
				<span class="top-bar-actions landing-cta__actions">
					<a href={resolve('/login')}>Log In</a>
					<span class="landing-cta__or"> or </span>
					<a href="{resolve('/login')}?mode=register">Sign Up</a>
				</span>
			</div>
		</div>
	</div>
	<a
		href="https://play.google.com/store/apps/details?id=com.bmdstudios.flit"
		target="_blank"
		rel="noopener"
		class="card"
	>
		<div><img src="/images/play_store.svg" alt="Android Play Store Logo" /></div>
		<div>
			<h2>Flit - App</h2>
			<h3 class="muted">Record your ideas anytime, anywhere.</h3>
			<p>Flit Android App</p>
			<ul>
				<li>Take notes and Transcribe Voice Recordings</li>
				<li>Organize your notes with Categories and Bi-Directional Relationships</li>
				<li>Full Import & Export of your notes</li>
				<li>100% Local and Secure, no sign-up required</li>
			</ul>
		</div>
	</a>
	<NewsletterSignup />
</div>

<div class="link-cards">
	<a href="https://www.indietools.app/productivity/flit-pkm" target="_blank" rel="noopener">
		<picture>
			<source
				media="(prefers-color-scheme: dark)"
				srcset="https://www.indietools.app/badges/listed-on-indietools-dark.png"
			/>
			<img
				src="https://www.indietools.app/badges/listed-on-indietools-light.png"
				alt="Listed on IndieTools"
				loading="lazy"
				decoding="async"
			/>
		</picture>
	</a>
	<a
		href="https://www.saashub.com/flit-pkm-com?utm_source=badge&utm_campaign=badge&utm_content=flit-pkm-com&badge_variant=color&badge_kind=approved"
		target="_blank"
	>
		<img
			src="https://cdn-b.saashub.com/img/badges/approved-color.png?v=1"
			alt="Flit-pkm.com badge"
			loading="lazy"
			decoding="async"
		/>
	</a>
	<a href="https://www.uneed.best/tool/flit">
		<picture>
			<source media="(prefers-color-scheme: dark)" srcset="https://www.uneed.best/EMBED3B.png" />
			<img
				src="https://www.uneed.best/EMBED3.png"
				alt="Uneed Embed Badge"
				loading="lazy"
				decoding="async"
			/>
		</picture>
	</a>
	<a href="https://openhunts.com" target="_blank" title="OpenHunts Club">
		<img
			alt="OpenHunts Club Member"
			src="https://cdn.openhunts.com/badges/club.webp"
			loading="lazy"
			decoding="async"
		/>
	</a>
	<a href="https://saastool.site/item/flit" target="_blank" rel="noopener noreferrer">
		<img
			src="https://saastool.site/badges/saastool-light.svg"
			alt="Featured on SaaSTool.site"
			loading="lazy"
			decoding="async"
		/>
	</a>
</div>

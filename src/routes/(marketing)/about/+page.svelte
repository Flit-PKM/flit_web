<script lang="ts">
	import { resolve } from '$app/paths';
	import JsonLd from '$lib/components/JsonLd.svelte';
	import LandingHead from '$lib/components/landing/LandingHead.svelte';
	import {
		LANDING_ABOUT_DESCRIPTION,
		LANDING_ABOUT_KEYWORDS,
		LANDING_ABOUT_TITLE,
		landingSubpageGraph
	} from '$lib/landing/schema';

	const jsonLd = landingSubpageGraph({
		path: '/about',
		name: LANDING_ABOUT_TITLE,
		description: LANDING_ABOUT_DESCRIPTION,
		about: 'https://flit-pkm.com/#organization',
		breadcrumb: 'About'
	});
</script>

<LandingHead
	title={LANDING_ABOUT_TITLE}
	description={LANDING_ABOUT_DESCRIPTION}
	keywords={LANDING_ABOUT_KEYWORDS}
	ogTitle={LANDING_ABOUT_TITLE}
	ogDescription={LANDING_ABOUT_DESCRIPTION}
	canonical="https://flit-pkm.com/about"
/>
<JsonLd data={jsonLd} />

<div class="main landing-main">
	<header class="page-header">
		<h1>I built Flit for myself. Plain and simple.</h1>
		<p class="muted">The short story behind an independent note app built in South Africa.</p>
	</header>
	<div class="main-prose">
		<h2>Why it exists</h2>
		<p>
			I wanted a note app I would actually use every day — straightforward, private, and dependable.
			No convoluted setup, no hacked-together workarounds, and no wondering who was tracking my
			data. Just a clean tool that did its job well.
		</p>
		<p>
			Then the way I work changed. Like a lot of people, I started working alongside AI agents every
			day — Claude, ChatGPT, coding assistants. Very quickly, the same friction showed up again.
			Everything I wanted an agent to know was already in my notes, yet I was still copying text
			into chats, uploading the same files twice, and re-explaining context every time I opened a
			new conversation.
		</p>
		<p>
			I didn't want my notes trapped inside one chat app, and I didn't want to hand an assistant the
			keys to my entire life just so it could read one project brief.
		</p>
		<p>
			So Flit grew into a shared space for both of us. Plain Markdown notes, split into spaces,
			where I decide which agent sees what.
		</p>
		<h2>Built from my own daily use</h2>
		<p>
			I am Johan Nel, a solo developer running BMD-Studios from Johannesburg, South Africa. Because
			I use Flit every day for my own notes and my own agents, every improvement starts from a real
			annoyance I ran into myself.
		</p>
		<p>
			Flit is still early. There is no venture funding, no growth team, and no hidden ad model —
			just a focused tool, paid for by an optional plan rather than your data. If you try it and hit
			a rough edge, I genuinely want to hear about it.
		</p>
	</div>

	<div class="card attention landing-cta">
		<div>
			<h2>Try it out, or say hello.</h2>
			<span class="top-bar-actions landing-cta__actions">
				<a href="{resolve('/login')}?mode=register" data-sveltekit-reload>Create a free account</a>
				<a class="landing-cta__secondary" href="mailto:admin@bmd-studios.com">Email Johan</a>
			</span>
		</div>
	</div>
</div>

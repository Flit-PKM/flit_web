<script lang="ts">
	import JsonLd from '$lib/components/JsonLd.svelte';
	import LandingHead from '$lib/components/landing/LandingHead.svelte';
	import { landingSubpageGraph } from '$lib/landing/schema';

	const title = 'Flit - Note Taking & Personal Knowledge Management | About';
	const description =
		'Flit is a simple, private note-taking and PKM tool built for daily use—easy, secure, and improved continuously by its creator. No clutter, no complex systems.';
	const jsonLd = landingSubpageGraph({
		path: '/about',
		name: title,
		description,
		about: 'https://flit-pkm.com/#organization',
		breadcrumb: 'About'
	});
</script>

<LandingHead
	{title}
	{description}
	keywords="note taking app, personal knowledge management, pkm, simple, private, daily use, privacy, second brain"
	ogTitle="Flit - Personal Note Taking & Knowledge Management | About"
	ogDescription="Flit is built by BMD-Studios with a focus on practical, privacy-conscious personal knowledge management tools."
	canonical="https://flit-pkm.com/about"
/>
<JsonLd data={jsonLd} />

<div class="main">
	<header class="page-header">
		<h1>About</h1>
		<p class="muted">The Why</p>
	</header>
	<div class="main-prose">
		<p>I built Flit for myself . . . Plain and Simple.</p>
		<p>
			I wanted a tool that was easy to use, private and secure. And that's exactly what Flit is.
		</p>
		<p>
			I needed a note taking app and personal knowledge management tool that <i>I</i> would use on a daily
			basis, built around my preferences and workflow. No complex and convoluted systems, or hacked together
			solutions; just something that worked.
		</p>
		<p>
			And because I'm using Flit on a daily basis, I'm constantly improving it and adding features
			that I actually use. Flit is not a complex system, it's a simple tool that does one thing and
			does it well.
		</p>
	</div>
</div>

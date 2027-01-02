<script lang="ts">
	import { resolve } from '$app/paths';
	import JsonLd from '$lib/components/JsonLd.svelte';
	import LandingHead from '$lib/components/landing/LandingHead.svelte';
	import { landingSubpageGraph } from '$lib/landing/schema';

	const title = 'Flit - Note Taking & Personal Knowledge Management | Apps';
	const description =
		'Explore the Flit ecosystem: Still meditation journal, Inkpot AI writing, and more apps for personal knowledge management.';
	const jsonLd = landingSubpageGraph({
		path: '/apps',
		name: title,
		description,
		breadcrumb: 'Apps',
		extra: [
			{
				'@type': 'ItemList',
				'@id': 'https://flit-pkm.com/apps#app-list',
				name: 'Flit apps',
				itemListElement: [
					{
						'@type': 'ListItem',
						position: 1,
						item: { '@id': 'https://flit-pkm.com/#software-flit-web' }
					},
					{
						'@type': 'ListItem',
						position: 2,
						item: { '@id': 'https://flit-pkm.com/#software-flit-android' }
					},
					{
						'@type': 'ListItem',
						position: 3,
						name: 'Still',
						description:
							'An elegant meditation timer and journal for the Flit ecosystem. Track sessions, set goals, and optionally sync journal entries with Flit Core.'
					},
					{
						'@type': 'ListItem',
						position: 4,
						name: 'Inkpot',
						description:
							'AI-enhanced writing webapp for the Flit ecosystem. Write, edit, and publish with AI suggestions and sources from your Flit Core database.'
					}
				]
			}
		]
	});
</script>

<LandingHead
	{title}
	{description}
	keywords="note taking app, personal knowledge management, pkm, Still, Inkpot, meditation journal, Flit ecosystem"
	ogTitle={title}
	ogDescription={description}
	canonical="https://flit-pkm.com/apps"
/>
<JsonLd data={jsonLd} />

<div class="main">
	<header class="page-header">
		<h1>Apps</h1>
		<p class="muted">The Flit ecosystem</p>
	</header>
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
	<div class="card">
		<div>
			<h2>Still</h2>
			<h3 class="muted">An Elegant Meditation Timer and Journal</h3>
			<p>Meditation timer and journaling for the Flit ecosystem</p>
			<ul>
				<li>Track your meditation sessions, set goals and journal your thoughts.</li>
				<li>Set daily Intentions to help you build better habits.</li>
				<li>100% Private, no ads, no tracking, no data collection</li>
				<li>
					Optionally sync your journal entries with Flit - Core for deeper insights and analysis
				</li>
			</ul>
		</div>
	</div>
	<div class="card">
		<div>
			<h2>Inkpot</h2>
			<h3 class="muted">AI enhanced writing webapp</h3>
			<p>AI enhanced writing webapp for the Flit ecosystem</p>
			<ul>
				<li>Write, edit, and publish your ideas with ease.</li>
				<li>Get AI-powered suggestions and feedback to improve your writing.</li>
				<li>Pull sources from your Flit - Core database for better references and insights.</li>
			</ul>
		</div>
	</div>
	<div class="card">
		<div>
			<h2>More to come...</h2>
			<p>More features and apps to come soon...</p>
		</div>
	</div>
</div>

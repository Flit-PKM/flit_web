<script lang="ts">
	import { resolve } from '$app/paths';
	import JsonLd from '$lib/components/JsonLd.svelte';
	import LandingHead from '$lib/components/landing/LandingHead.svelte';
	import {
		LANDING_FEATURES_DESCRIPTION,
		LANDING_FEATURES_KEYWORDS,
		LANDING_FEATURES_TITLE,
		landingSubpageGraph
	} from '$lib/landing/schema';

	const jsonLd = landingSubpageGraph({
		path: '/features',
		name: LANDING_FEATURES_TITLE,
		description: LANDING_FEATURES_DESCRIPTION,
		about: 'https://flit-pkm.com/#software-flit-web',
		breadcrumb: 'Features',
		extra: [
			{
				'@type': 'ItemList',
				'@id': 'https://flit-pkm.com/features#feature-list',
				name: 'Simple tools for you and your agents',
				itemListElement: [
					{
						'@type': 'ListItem',
						position: 1,
						name: 'Shared Spaces & Per-Agent Access',
						description:
							'Group your notes into separate spaces. Each connected agent only sees the spaces you explicitly grant it.'
					},
					{
						'@type': 'ListItem',
						position: 2,
						name: 'Live Notes Your Agents Can Read and Add To',
						description:
							'Once connected, your agents can search your allowed spaces, read full notes, follow links between related notes, and create new notes directly from your chats.'
					},
					{
						'@type': 'ListItem',
						position: 3,
						name: 'Links, Tags & Fast Search',
						description:
							'Link related notes to each other and organise them with tags. Flit tracks backlinks and searches by both exact keywords and meaning.'
					},
					{
						'@type': 'ListItem',
						position: 4,
						name: 'Web App & Android with On-Device Voice Notes',
						description:
							'Write, search, and manage your spaces from any browser. On Android, capture thoughts or record voice memos with 100% on-device transcription.'
					},
					{
						'@type': 'ListItem',
						position: 5,
						name: 'Plain Markdown, Full Import & Export',
						description:
							'Notes are stored as standard .md files. Import a ZIP of Markdown notes into a space, or export any space as a ZIP whenever you want.'
					},
					{
						'@type': 'ListItem',
						position: 6,
						name: 'Sync, Backup & Encryption (Flit Core)',
						description:
							'Notes in the browser are free. Flit Core adds multi-device sync, automatic backups, database encryption at rest and in transit, and access to connect your AI agents.'
					}
				]
			}
		]
	});
</script>

<LandingHead
	title={LANDING_FEATURES_TITLE}
	description={LANDING_FEATURES_DESCRIPTION}
	keywords={LANDING_FEATURES_KEYWORDS}
	ogTitle={LANDING_FEATURES_TITLE}
	ogDescription={LANDING_FEATURES_DESCRIPTION}
	canonical="https://flit-pkm.com/features"
/>
<JsonLd data={jsonLd} />

<div class="main landing-main">
	<header class="page-header">
		<h1>Simple tools for you and your agents.</h1>
		<p class="muted">
			Everything you need to keep live notes, control what each assistant can reach, and own every
			word you write.
		</p>
	</header>

	<section class="landing-section">
		<h2>Spaces decide which agent sees what.</h2>
		<p>
			Group your notes into separate spaces — one for a client project, one for your codebase notes,
			one for personal thinking. Each connected agent only sees the spaces you explicitly grant it.
			You can add a space, remove a space, or disconnect an agent in seconds.
		</p>
	</section>

	<section class="landing-section">
		<h2>Always current, with no copy-pasting.</h2>
		<p>
			Once connected, your agents can search your allowed spaces, read full notes, follow links
			between related notes, and create new notes directly from your chats. You can also have edits
			wait for your OK, and no agent can ever delete a note.
		</p>
	</section>

	<section class="landing-section">
		<h2>Find what you wrote, even when you forget the exact words.</h2>
		<p>
			Link related notes to each other and organise them with tags. Flit tracks backlinks and
			relationships between your notes automatically, and searches by both exact keywords and
			meaning so you and your agents find the right note fast.
		</p>
	</section>

	<section class="landing-section">
		<h2>At your desk or on a walk.</h2>
		<p>
			Write, search, and manage your spaces from any browser in the Flit web app. On Android,
			capture thoughts quickly or record voice memos with 100% on-device transcription — your audio
			is transcribed locally on your phone, with no tracking and no data collected.
		</p>
		<p>
			<a
				href="https://play.google.com/store/apps/details?id=com.bmdstudios.flit"
				target="_blank"
				rel="noopener">Get Flit on Google Play</a
			>
		</p>
	</section>

	<section class="landing-section">
		<h2>No lock-in, ever.</h2>
		<p>
			Your notes are stored as standard `.md` files with your exact text preserved. Import a ZIP of
			Markdown notes into a space, or export any space as a ZIP whenever you want a local backup or
			want to move elsewhere. Your notes stay Obsidian-friendly too.
		</p>
	</section>

	<section class="landing-section">
		<h2>Private by default, backed up automatically.</h2>
		<p>
			Notes in the browser are free. Upgrading to Flit Core ($5.99/month or $69.95/year) adds
			multi-device sync, automatic backups, database encryption at rest and in transit, and full
			access to connect your AI agents.
		</p>
	</section>

	<div class="card attention landing-cta">
		<div>
			<h2>Ready to give your agents a clean place to work?</h2>
			<p>Start with free notes in your browser, or connect your first agent with Flit Core.</p>
			<span class="top-bar-actions landing-cta__actions">
				<a href="{resolve('/login')}?mode=register" data-sveltekit-reload>Start free</a>
				<a class="landing-cta__secondary" href={resolve('/billing')} data-sveltekit-reload
					>See pricing</a
				>
			</span>
		</div>
	</div>
</div>

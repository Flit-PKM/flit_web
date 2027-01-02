<script lang="ts">
	import JsonLd from '$lib/components/JsonLd.svelte';
	import LandingHead from '$lib/components/landing/LandingHead.svelte';
	import { landingSubpageGraph } from '$lib/landing/schema';

	const title = 'Flit - Note Taking & Personal Knowledge Management | Features';
	const description =
		'Organize notes with categories, bi-directional links, and color coding. Transcribe voice locally on Android, sync with encrypted backup on Flit Core, import/export freely, and connect AI tools via MCP.';
	const jsonLd = landingSubpageGraph({
		path: '/features',
		name: title,
		description,
		about: 'https://flit-pkm.com/#software-flit-web',
		breadcrumb: 'Features',
		extra: [
			{
				'@type': 'ItemList',
				'@id': 'https://flit-pkm.com/features#feature-list',
				name: 'What you can do with Flit',
				itemListElement: [
					{
						'@type': 'ListItem',
						position: 1,
						name: 'Personal Note Taking and Knowledge Management',
						description:
							"Flit is first and foremost a note taking app. Naturally, that requires the ability to manage your notes and build a knowledge base. This includes bi-directional relation mapping and the categorization of notes, 'pinned' status and color coding."
					},
					{
						'@type': 'ListItem',
						position: 2,
						name: 'Voice Transcription',
						description:
							'The Android app features 100% local voice note transcription, with optional online transcription and formatting.'
					},
					{
						'@type': 'ListItem',
						position: 3,
						name: 'Multi-Device Sync and Secure Backup',
						description:
							"Flit - Core allows you to sync your notes across web and your devices. Automatic backups give you total peace of mind. The database your online notes are stored in, features 'at rest' and 'in transit' encryption."
					},
					{
						'@type': 'ListItem',
						position: 4,
						name: 'Full Import & Export',
						description:
							'Bring your existing notes from other apps or export everything whenever you want. Your data is never locked in.'
					},
					{
						'@type': 'ListItem',
						position: 5,
						name: 'MCP Server',
						description:
							'Flit - Core features a MCP server, allowing your AI tools to access your notes and manage your knowledge base.'
					}
				]
			}
		]
	});
</script>

<LandingHead
	{title}
	{description}
	keywords="note taking app, personal knowledge management, pkm, voice transcription, bi-directional relationships, second brain, secure, private, encrypted, sync, backup, import, export, MCP server, encryption, local transcription"
	ogTitle="Flit - Personal Note Taking & Knowledge Management | Features"
	ogDescription="Take notes, transcribe voice recordings, organize with categories and bi-directional links, import and export freely, and sync across devices with Flit."
	canonical="https://flit-pkm.com/features"
/>
<JsonLd data={jsonLd} />

<div class="main">
	<header class="page-header">
		<h1>Features</h1>
		<p class="muted">What you can do with Flit</p>
	</header>
	<div class="main-prose">
		<h3>What you can do with Flit</h3>
		<h4>- Personal Note Taking and Knowledge Management</h4>
		<p class="muted">
			Flit is first and foremost a note taking app. Naturally, that requires the ability to manage
			your notes and build a knowledge base. This includes bi-directional relation mapping and the
			categorization of notes, 'pinned' status and color coding.
		</p>
		<h4>- Voice Transcription</h4>
		<p class="muted">
			The Android app features 100% local voice note transcription, with optional online
			transcription and formatting.
		</p>
		<h4>- Multi-Device Sync and Secure Backup</h4>
		<p class="muted">
			Flit - Core allows you to sync your notes across web and your devices. Automatic backups give
			you total peace of mind. The database your online notes are stored in, features 'at rest' and
			'in transit' encryption.
		</p>
		<h4>- Full Import & Export</h4>
		<p class="muted">
			Bring your existing notes from other apps or export everything whenever you want. Your data is
			never locked in.
		</p>
		<h4>- MCP Server</h4>
		<p class="muted">
			Flit - Core features a MCP server, allowing your AI tools to access your notes and manage your
			knowledge base.
		</p>
	</div>
</div>

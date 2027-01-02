const ORIGIN = 'https://flit-pkm.com';

export const LANDING_TITLE = 'Flit — Shared Notes & Spaces for You and Your AI Agents';

export const LANDING_HOME_DESCRIPTION =
	'Keep live Markdown notes that Claude, ChatGPT, and Cursor can read and update. Control which agent sees which space, with no copy-pasting and no lock-in.';

export const LANDING_OG_DESCRIPTION = LANDING_HOME_DESCRIPTION;

export const LANDING_HOME_KEYWORDS =
	'shared notes for AI agents, connect notes to Claude and ChatGPT, give Claude access to my notes, Markdown notes for Cursor and Claude';

export const LANDING_FEATURES_TITLE = 'Features — Shared Spaces, Live Notes & Agent Access | Flit';

export const LANDING_FEATURES_DESCRIPTION =
	'Organise notes into spaces, choose what each AI agent can see, capture voice notes on Android, and export plain Markdown anytime. No lock-in.';

export const LANDING_FEATURES_KEYWORDS =
	'notes app for Claude and ChatGPT, AI agent shared workspace notes, Markdown notes app with AI access, private notes app Android voice transcription';

export const LANDING_ABOUT_TITLE = 'About Flit — Built by Johan Nel for Working with AI Agents';

export const LANDING_ABOUT_DESCRIPTION =
	'Flit started as a private note app Johan Nel built for himself in South Africa. Today it is a shared space for his notes and the AI agents he works with.';

export const LANDING_ABOUT_KEYWORDS =
	'Flit note app, indie Markdown notes app, private note taking app for AI, solo developer note app';

const ANDROID_DESCRIPTION =
	'Flit for Android: jot down notes on the go or record voice notes with 100% on-device transcription. No cloud upload required to turn speech into text.';

export function landingHomeGraph(): Record<string, unknown> {
	return {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'Organization',
				'@id': `${ORIGIN}/#organization`,
				name: 'BMD-Studios',
				url: 'https://bmd-studios.com/'
			},
			{
				'@type': 'Brand',
				'@id': `${ORIGIN}/#brand`,
				name: 'Flit',
				logo: `${ORIGIN}/static/images/flit_app_logo.svg`
			},
			{
				'@type': 'WebSite',
				'@id': `${ORIGIN}/#website`,
				url: `${ORIGIN}/`,
				name: 'Flit',
				description: LANDING_HOME_DESCRIPTION,
				publisher: { '@id': `${ORIGIN}/#organization` },
				inLanguage: 'en-US'
			},
			{
				'@type': 'SoftwareApplication',
				'@id': `${ORIGIN}/#software-flit-web`,
				name: 'Flit',
				applicationCategory: 'ProductivityApplication',
				operatingSystem: 'Web',
				url: `${ORIGIN}/`,
				description: LANDING_HOME_DESCRIPTION,
				image: `${ORIGIN}/static/images/twitter_card3.png`,
				publisher: { '@id': `${ORIGIN}/#organization` },
				offers: [
					{
						'@type': 'Offer',
						name: 'Free',
						price: '0',
						priceCurrency: 'USD',
						url: `${ORIGIN}/billing`,
						description: 'Plain web access and the Android app without sync.'
					},
					{
						'@type': 'Offer',
						name: 'Flit Core',
						price: '5.99',
						priceCurrency: 'USD',
						url: `${ORIGIN}/billing`,
						description: 'Adds app sync and agent connections. Billed monthly.',
						priceSpecification: {
							'@type': 'UnitPriceSpecification',
							price: '5.99',
							priceCurrency: 'USD',
							billingDuration: 'P1M',
							referenceQuantity: {
								'@type': 'QuantitativeValue',
								value: 1,
								unitCode: 'MON'
							}
						}
					},
					{
						'@type': 'Offer',
						name: 'Flit Core yearly',
						price: '69.95',
						priceCurrency: 'USD',
						url: `${ORIGIN}/billing`,
						description: 'Adds app sync and agent connections. Billed yearly.',
						priceSpecification: {
							'@type': 'UnitPriceSpecification',
							price: '69.95',
							priceCurrency: 'USD',
							billingDuration: 'P1Y',
							referenceQuantity: {
								'@type': 'QuantitativeValue',
								value: 1,
								unitCode: 'ANN'
							}
						}
					}
				]
			},
			{
				'@type': 'SoftwareApplication',
				'@id': `${ORIGIN}/#software-flit-android`,
				name: 'Flit',
				applicationCategory: 'ProductivityApplication',
				operatingSystem: 'Android',
				downloadUrl: 'https://play.google.com/store/apps/details?id=com.bmdstudios.flit',
				description: ANDROID_DESCRIPTION,
				image: `${ORIGIN}/static/images/twitter_card3.png`,
				publisher: { '@id': `${ORIGIN}/#organization` }
			},
			{
				'@type': 'WebPage',
				'@id': `${ORIGIN}/#webpage`,
				url: `${ORIGIN}/`,
				name: LANDING_TITLE,
				description: LANDING_HOME_DESCRIPTION,
				isPartOf: { '@id': `${ORIGIN}/#website` },
				about: { '@id': `${ORIGIN}/#software-flit-web` }
			},
			{
				'@type': 'FAQPage',
				'@id': `${ORIGIN}/#faq`,
				isPartOf: { '@id': `${ORIGIN}/#webpage` },
				mainEntity: [
					{
						'@type': 'Question',
						name: 'Which AI agents work with Flit?',
						acceptedAnswer: {
							'@type': 'Answer',
							text: 'Flit works with Claude, ChatGPT, Cursor, and any other assistant or editor that supports remote connections (using the open MCP standard).'
						}
					},
					{
						'@type': 'Question',
						name: 'Can an agent read all of my notes?',
						acceptedAnswer: {
							'@type': 'Answer',
							text: 'No. You choose which spaces each connected agent can access. If you keep personal notes in a separate space, a work agent cannot see or search them.'
						}
					},
					{
						'@type': 'Question',
						name: 'Can an agent overwrite or delete my notes?',
						acceptedAnswer: {
							'@type': 'Answer',
							text: 'Agents can never delete your notes. You choose how much each agent can do when you connect it, and you can change or revoke access anytime.'
						}
					},
					{
						'@type': 'Question',
						name: 'What happens if I stop using Flit?',
						acceptedAnswer: {
							'@type': 'Answer',
							text: 'Export any space as a ZIP of plain Markdown files in one click. Nothing is trapped in a proprietary format.'
						}
					}
				]
			}
		]
	};
}

export function landingSubpageGraph(page: {
	path: string;
	name: string;
	description: string;
	about?: string;
	extra?: Record<string, unknown>[];
	breadcrumb: string;
}): Record<string, unknown> {
	const url = `${ORIGIN}${page.path}`;
	const webpage: Record<string, unknown> = {
		'@type': page.path === '/about' ? ['WebPage', 'AboutPage'] : 'WebPage',
		'@id': `${url}#webpage`,
		url,
		name: page.name,
		description: page.description,
		isPartOf: { '@id': `${ORIGIN}/#website` }
	};
	if (page.about) webpage.about = { '@id': page.about };
	return {
		'@context': 'https://schema.org',
		'@graph': [
			webpage,
			{
				'@type': 'BreadcrumbList',
				'@id': `${url}#breadcrumb`,
				itemListElement: [
					{ '@type': 'ListItem', position: 1, name: 'Home', item: `${ORIGIN}/` },
					{ '@type': 'ListItem', position: 2, name: page.breadcrumb, item: url }
				]
			},
			...(page.extra ?? [])
		]
	};
}

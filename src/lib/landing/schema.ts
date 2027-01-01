const ORIGIN = 'https://flit-pkm.com';

export const LANDING_TITLE = 'Flit - Note Taking & Personal Knowledge Management';

export const LANDING_HOME_DESCRIPTION =
	'Build your second brain with Flit—a clean, private PKM app. Capture ideas, explore your knowledge graph, sync securely, and import/export freely. No clutter, no tracking.';

export const LANDING_OG_DESCRIPTION =
	'Flit is a clean, private note-taking app for capturing ideas, transcribing voice recordings, organizing with categories and bi-directional links, and syncing across all your devices. Full import/export and automatic backups.';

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
				description: LANDING_OG_DESCRIPTION,
				image: `${ORIGIN}/static/images/twitter_card3.png`,
				publisher: { '@id': `${ORIGIN}/#organization` }
			},
			{
				'@type': 'SoftwareApplication',
				'@id': `${ORIGIN}/#software-flit-android`,
				name: 'Flit',
				applicationCategory: 'ProductivityApplication',
				operatingSystem: 'Android',
				downloadUrl: 'https://play.google.com/store/apps/details?id=com.bmdstudios.flit',
				description: LANDING_OG_DESCRIPTION,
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

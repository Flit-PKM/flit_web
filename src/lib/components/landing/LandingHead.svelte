<script lang="ts">
	interface Props {
		title: string;
		description: string;
		keywords: string;
		ogTitle: string;
		ogDescription: string;
		canonical: string;
	}

	let { title, description, keywords, ogTitle, ogDescription, canonical }: Props = $props();
	const image = 'https://flit-pkm.com/static/images/twitter_card3.png';
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="title" content={title} />
	<meta name="description" content={description} />
	<meta name="keywords" content={keywords} />
	<meta name="author" content="Flit" />
	<meta name="robots" content="index, follow" />
	<meta name="language" content="English" />
	<meta name="theme-color" content="oklch(0.63 0.2 240)" />

	<meta property="og:type" content="website" />
	<meta property="og:url" content={canonical} />
	<meta property="og:title" content={ogTitle} />
	<meta property="og:description" content={ogDescription} />
	<meta property="og:image" content={image} />
	<meta property="og:image:alt" content="Flit — Personal Note Taking and Knowledge Management" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="628" />
	<meta property="og:site_name" content="Flit" />
	<meta property="og:locale" content="en_US" />

	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:url" content={canonical} />
	<meta name="twitter:title" content={ogTitle} />
	<meta name="twitter:description" content={ogDescription} />
	<meta name="twitter:image" content={image} />
	<meta name="twitter:image:alt" content="Flit — Personal Note Taking and Knowledge Management" />
	<meta name="twitter:creator" content="@mrblindmouse" />

	<link rel="icon" type="image/svg+xml" href="/static/images/flit_app_logo.svg" />
	<link rel="manifest" href="/static/images/site.webmanifest" />
	<link rel="canonical" href={canonical} />
</svelte:head>

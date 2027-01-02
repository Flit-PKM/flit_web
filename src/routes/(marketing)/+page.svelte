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
		LANDING_HOME_KEYWORDS,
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
	keywords={LANDING_HOME_KEYWORDS}
	ogTitle={LANDING_TITLE}
	ogDescription={LANDING_OG_DESCRIPTION}
	canonical="https://flit-pkm.com/"
/>
<JsonLd data={landingHomeGraph()} />

<div class="hero-container">
	<div class="hero">
		<h1>Shared spaces for you and your agents. On your terms.</h1>
		<p class="muted">
			Stop copying the same notes into every new chat. Keep your notes and docs in one live place
			that Claude, ChatGPT, Cursor, and your other agents can read and add to — only in the spaces
			you allow.
		</p>
		<span class="top-bar-actions landing-cta__actions">
			<a href="{resolve('/login')}?mode=register" data-sveltekit-reload>Start free</a>
			<a class="landing-cta__secondary" href="#how-it-works">See how it works</a>
		</span>
		<p class="landing-microcopy">
			Free for notes in your browser. Paid Flit Core plan adds sync, backup, encryption at rest, and
			agent connections.
		</p>
	</div>
</div>

<div class="main landing-main">
	<section class="landing-section">
		<p class="landing-eyebrow">Why Flit</p>
		<h2>Your notes are already written. Your agents just can't reach them.</h2>
		<p>
			Most of what you want an assistant to know is already sitting in your notes — a project brief,
			meeting decisions, a list of open questions. Today, getting that context into a chat is still
			manual work.
		</p>
		<div class="landing-compare">
			<div class="card landing-panel">
				<div>
					<h3>What you do today</h3>
					<ul>
						<li>
							<strong>Copy and paste into every chat.</strong> Fine for one paragraph. Tiresome by the
							third conversation, and nothing carries over to the next tool.
						</li>
						<li>
							<strong>Upload files to a project.</strong> You upload a doc to Claude, then again to ChatGPT.
							The moment you change a line, both copies are out of date.
						</li>
						<li>
							<strong>Rely on built-in chat memory.</strong> Each assistant keeps a rough summary locked
							inside one app. That summary is hard to edit, and it is not a shared living document you
							can open to other tools.
						</li>
					</ul>
				</div>
			</div>
			<div class="card landing-panel">
				<div>
					<h3>With Flit</h3>
					<ul>
						<li>
							<strong>One live copy.</strong> Edit a note once, and every connected agent sees the latest
							version straight away.
						</li>
						<li>
							<strong>Shared across your tools.</strong> Connect Claude, ChatGPT, Cursor, or any other
							agent that supports connections to the same notes.
						</li>
						<li>
							<strong>You set the boundaries.</strong> Split your notes into spaces and choose exactly
							which space each agent is allowed to see.
						</li>
					</ul>
				</div>
			</div>
		</div>
	</section>

	<section class="landing-section" id="how-it-works">
		<p class="landing-eyebrow">How it works</p>
		<h2>Three steps to a shared workspace.</h2>
		<ol class="landing-steps">
			<li class="card landing-panel">
				<div>
					<h3>Create a space and write your notes</h3>
					<p>
						Start with your default space or add new ones for work, side projects, or personal
						notes. Write in clean Markdown, or import an existing folder of notes.
					</p>
				</div>
			</li>
			<li class="card landing-panel">
				<div>
					<h3>Connect your agent and pick its spaces</h3>
					<p>
						Connect Claude, ChatGPT, Cursor, or another supported agent in a few clicks. Choose
						which spaces it can access and how much it can do.
					</p>
				</div>
			</li>
			<li class="card landing-panel">
				<div>
					<h3>Work from the same live notes</h3>
					<p>
						Ask your agent to check a brief, pull up past decisions, or save a summary from your
						chat. You both read and build on the same up-to-date notes.
					</p>
				</div>
			</li>
		</ol>
	</section>

	<section class="landing-section">
		<p class="landing-eyebrow">Built for how you actually work</p>
		<h2>A quiet note app for you. A live reference for your agents.</h2>
		<div class="landing-grid">
			<div class="card landing-panel">
				<div>
					<h3>Live notes, always current</h3>
					<p>
						No stale uploads and no re-explaining a project from scratch. When you or an agent
						updates a note, it is current everywhere.
					</p>
				</div>
			</div>
			<div class="card landing-panel">
				<div>
					<h3>Spaces decide which agent sees what</h3>
					<p>
						Keep client work, personal journals, and coding docs apart. A new connection starts with
						access to one space only, and you can grant or revoke spaces anytime. Connected agents
						can never delete your notes.
					</p>
				</div>
			</div>
			<div class="card landing-panel">
				<div>
					<h3>Works with the agents you already use</h3>
					<p>
						You are not tied to one AI company. Connect Claude, ChatGPT, Cursor, and any other agent
						that supports external connections to the same spaces.
					</p>
				</div>
			</div>
			<div class="card landing-panel">
				<div>
					<h3>Private by default</h3>
					<p>
						No ads, no tracking, and no selling your data. On Flit Core, your online notes are
						encrypted in transit and at rest, with automatic backups.
					</p>
				</div>
			</div>
		</div>
	</section>

	<section class="landing-section">
		<p class="landing-eyebrow">Everywhere you take notes</p>
		<h2>Write on the web. Capture on Android.</h2>
		<p>
			Flit is a fast, distraction-free note app first. Organise spaces, link ideas, and review agent
			updates in the web app. On Android, jot down notes on the go or record voice notes with 100%
			on-device transcription — no cloud upload required to turn speech into text.
		</p>
		<span class="top-bar-actions landing-cta__actions">
			<a href={resolve('/login')} data-sveltekit-reload>Open Web App</a>
			<a
				href="https://play.google.com/store/apps/details?id=com.bmdstudios.flit"
				target="_blank"
				rel="noopener">Get it on Google Play</a
			>
		</span>
		<p class="landing-microcopy">
			Play Store data safety: no data collected, no data shared with third parties.
		</p>
	</section>

	<section class="landing-section">
		<h2>Plain Markdown. Yours to keep.</h2>
		<p>
			Every note in Flit is stored as a plain Markdown file — your exact text, untouched. Export any
			space as a ZIP of `.md` files whenever you like, or bring your existing Markdown notes in.
			Your notes also play nicely with Obsidian.
		</p>
	</section>

	<section class="landing-section" id="pricing">
		<p class="landing-eyebrow">Pricing</p>
		<h2>Start free. Upgrade when you want sync and agent access.</h2>
		<div class="landing-compare">
			<div class="card landing-panel">
				<div>
					<h3>Free ($0)</h3>
					<ul>
						<li>Take and organise Markdown notes in your browser</li>
						<li>Export your notes anytime</li>
					</ul>
					<span class="top-bar-actions landing-cta__actions">
						<a href="{resolve('/login')}?mode=register" data-sveltekit-reload>Start free</a>
					</span>
				</div>
			</div>
			<div class="card landing-panel">
				<div>
					<h3>Flit Core ($5.99/month or $69.95/year — save 15%)</h3>
					<ul>
						<li>Connect your AI agents to your spaces</li>
						<li>Multi-device sync and automatic backup</li>
						<li>Database encryption at rest and in transit</li>
						<li>Connected apps</li>
					</ul>
					<span class="top-bar-actions landing-cta__actions">
						<a href={resolve('/billing')} data-sveltekit-reload>Choose Flit Core</a>
					</span>
				</div>
			</div>
		</div>
	</section>

	<section class="landing-section">
		<h2>Common questions</h2>
		<div class="landing-faq">
			<details>
				<summary>Which AI agents work with Flit?</summary>
				<p>
					Flit works with Claude, ChatGPT, Cursor, and any other assistant or editor that supports
					remote connections (using the open MCP standard).
				</p>
			</details>
			<details>
				<summary>Can an agent read all of my notes?</summary>
				<p>
					No. You choose which spaces each connected agent can access. If you keep personal notes in
					a separate space, a work agent cannot see or search them.
				</p>
			</details>
			<details>
				<summary>Can an agent overwrite or delete my notes?</summary>
				<p>
					Agents can never delete your notes. You choose how much each agent can do when you connect
					it, and you can change or revoke access anytime.
				</p>
			</details>
			<details>
				<summary>What happens if I stop using Flit?</summary>
				<p>
					Export any space as a ZIP of plain Markdown files in one click. Nothing is trapped in a
					proprietary format.
				</p>
			</details>
		</div>
	</section>

	<div class="card attention landing-cta">
		<div>
			<h2>Be one of the first to share a space with your agents.</h2>
			<p>
				Flit is a new, independent tool built by a solo developer. Create a free account, try it
				with your own notes, and help shape what comes next.
			</p>
			<span class="top-bar-actions landing-cta__actions">
				<a href="{resolve('/login')}?mode=register" data-sveltekit-reload
					>Create your free account</a
				>
			</span>
		</div>
	</div>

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

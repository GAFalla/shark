<!--
@component
The outside of every signed-in page: its title, also in the browser's tab, a line saying what the
page is for, its actions, and its width. Everything else on the page goes inside it. Pages people
see signed out, such as sign-in, use a Public page instead.

The guide under Patterns/Page layouts shows the three kinds of page made with it.
-->

<script lang="ts">
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import type { Snippet } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { Button } from '#lib/components/ui/button/index.js';
	import { lastVisited, remember } from '#lib/last-visited.ts';
	import { m } from '#lib/paraglide/messages.js';

	interface Props {
		/** What the page is, or the name of the one thing it shows. */
		title: string;
		/** One sentence under the title, saying what the page is for. */
		description?: string;
		/** The tab's text, when it is not the title followed by the app's name. */
		tab?: string;
		/**
		 * For a list: that this is not its newest page, and what it is searched for. The tab's title
		 * says so, and so does the screen reader as the page changes, since it reads the title.
		 */
		older?: boolean;
		search?: string;
		/**
		 * The list this page's thing belongs to: its name, and its address from `resolve()`. The link
		 * goes back to the list as it was last seen, on the same page and with the same search.
		 */
		back?: { label: string; href: string };
		/** `wide` is for a table of five columns or more. Anything else reads better narrow. */
		width?: 'narrow' | 'wide';
		/** A Badge with the state of the thing the page shows. */
		status?: Snippet;
		/** What can be done to the thing the page shows: at most one `default` Button. */
		actions?: Snippet;
		/** The page's content. */
		children?: Snippet;
	}
	let {
		title,
		description,
		tab,
		older = false,
		search,
		back,
		width = 'narrow',
		status,
		actions,
		children
	}: Props = $props();

	// Every signed-in page is a Page, so each notes where it was seen, for the way back to it.
	afterNavigate(({ to }) => {
		if (to) remember(to.url);
	});
</script>

<svelte:head>
	<title>
		{tab ??
			(search
				? m.page_title_search({ page: title, search })
				: older
					? m.page_title_older({ page: title })
					: m.page_title({ page: title }))}
	</title>
</svelte:head>

<!-- A container, so what is inside arranges itself by the room the page has, not by the screen's:
	the sidebar takes some of it. -->
<div
	class={[
		'@container mx-auto grid w-full content-start gap-gutter p-gutter',
		width === 'wide' ? 'max-w-5xl' : 'max-w-2xl'
	]}
>
	<header class="grid gap-2">
		{#if back}
			<Button
				variant="ghost"
				size="sm"
				href={lastVisited(back.href)}
				class="-ml-2 justify-self-start"
			>
				<ChevronLeftIcon />
				{back.label}
			</Button>
		{/if}
		<!-- The actions go under the title when they do not fit beside it. -->
		<div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
			<div class="grid min-w-0 gap-1">
				<div class="flex flex-wrap items-center gap-2">
					<h1 class="text-heading wrap-anywhere">{title}</h1>
					{@render status?.()}
				</div>
				{#if description}
					<p class="text-body wrap-anywhere text-muted-foreground">{description}</p>
				{/if}
			</div>
			{#if actions}<div class="flex flex-wrap gap-2">{@render actions()}</div>{/if}
		</div>
	</header>
	{@render children?.()}
</div>

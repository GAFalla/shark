<!--
@component
A part of a page whose data usually takes longer than about a second. The rest of the page
arrives first; this part shows a skeleton, then its content, or what went wrong with a way to try
again. Anything quicker is awaited with the page.
-->

<script lang="ts" generics="T">
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import type { Snippet } from 'svelte';
	import { browser } from '$app/env';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { failureReason } from '#lib/toast-failure.ts';
	import type { SectionQuery } from './section-query.ts';

	// A part of a page whose data is slow, such as a report. The rest of the page does not wait for
	// it, and if it fails, only it fails. See "Waiting and failure" in AGENTS.md.
	interface Props {
		/** The section's heading. */
		title: string;
		/** The section's data, not awaited: `query={getReport()}`. */
		query: SectionQuery<T>;
		/** What shows until the data arrives: a skeleton as tall as the content. */
		skeleton: Snippet;
		/** The content, given the data. */
		children: Snippet<[T]>;
	}
	let { title, query, skeleton, children }: Props = $props();

	const uid = $props.id();
	let section = $state<HTMLElement>();

	// The server never starts the query: it sends the skeleton without waiting for the data, so it
	// would do the slow work for nothing, and the browser would then ask for it again.
	const error = $derived(browser ? query.error : undefined);
	const busy = $derived(browser ? query.loading : true);

	// Other data, such as another month of a report, is another query, which has nothing to show
	// yet. What was there stays until it arrives. If it fails, what was there goes, because it does
	// not answer what was asked for.
	let last: { data: T } | undefined;
	const loaded = $derived.by(() => {
		if (!browser) return undefined;
		// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- lint cannot see that `current` may be undefined here; the type checker can
		if (query.ready) last = { data: query.current as T };
		else if (query.error) last = undefined;
		return last;
	});

	async function retry() {
		if (query.loading) return;
		try {
			await query.refresh();
			// The button has gone, and the focus with it. Put it where the content now is.
			section?.focus();
		} catch {
			// The section says so itself.
		}
	}
</script>

{#snippet tryAgain()}
	<Button variant="outline" size="sm" onclick={retry}>
		{#if busy}<Spinner role="presentation" aria-hidden="true" />{/if}
		{m.section_retry()}
	</Button>
{/snippet}

<section
	bind:this={section}
	aria-labelledby="{uid}-title"
	tabindex="-1"
	class="grid gap-stack outline-none"
>
	<!-- As tall as the button, so that the content does not move when it appears. -->
	<header class="flex min-h-8 flex-wrap items-center justify-between gap-2">
		<h2 id="{uid}-title" class="text-subheading">{title}</h2>
		<div class="flex flex-wrap items-center gap-2 text-caption text-muted-foreground">
			<!-- Always there, because a screen reader announces changes inside a status, not a status
				that has just appeared. -->
			<div role="status">
				{#if loaded && error}
					{m.section_update_failed()}
					{failureReason(error).description}
				{:else if loaded && busy}
					<!-- Waits a moment before it shows, so that a quick update does not flicker. -->
					<span class="flex animate-in items-center gap-2 delay-300 fill-mode-both fade-in">
						<Spinner role="presentation" aria-hidden="true" />
						{m.section_updating()}
					</span>
				{:else if error}
					<span class="sr-only">{m.section_failed({ section: title })}</span>
				{:else if !loaded}
					<span class="sr-only">{m.section_loading({ section: title })}</span>
				{/if}
			</div>
			{#if loaded && error}{@render tryAgain()}{/if}
		</div>
	</header>

	{#if loaded}
		{@render children(loaded.data)}
	{:else if error}
		<!-- Without a role, since the status above announces it. -->
		<Alert.Root role={undefined}>
			<CircleAlertIcon />
			<Alert.Title>{m.section_failed({ section: title })}</Alert.Title>
			<Alert.Description class="grid justify-items-start gap-2">
				{failureReason(error).description}
				{@render tryAgain()}
			</Alert.Description>
		</Alert.Root>
	{:else}
		<div aria-hidden="true">{@render skeleton()}</div>
	{/if}
</section>

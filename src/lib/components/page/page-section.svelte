<!--
@component
A part of a page with a heading of its own, inside a Page. A page about one thing, such as a
list, needs none. For a part whose data is slow, use a Slow section, which has its own heading.
-->

<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		/** One sentence under the heading, if it needs explaining. */
		description?: string;
		/** What can be done to this part of the page: quieter Buttons than the page's own. */
		actions?: Snippet;
		children: Snippet;
	}
	let { title, description, actions, children }: Props = $props();

	const uid = $props.id();
</script>

<section aria-labelledby="{uid}-title" class="grid gap-stack">
	<header class="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
		<div class="grid min-w-0 gap-1">
			<h2 id="{uid}-title" class="text-subheading">{title}</h2>
			{#if description}<p class="text-body text-muted-foreground">{description}</p>{/if}
		</div>
		{#if actions}<div class="flex flex-wrap gap-2">{@render actions()}</div>{/if}
	</header>
	{@render children()}
</section>

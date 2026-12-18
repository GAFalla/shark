<!--
@component
The outside of every page people see signed out, such as sign-in: one card in the middle of the
screen, its title the page's heading and the tab's title. Put the card's content in it, a
`Card.Content` and a `Card.Footer`, inside a form if there is one. Signed-in pages use a Page.
-->

<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import { m } from '#lib/paraglide/messages.js';

	interface Props {
		/** What the page is for: "Sign in". */
		title: string;
		/** One sentence under the title. */
		description?: string;
		/** Something true of the page, above the card: an Alert, such as "Your password has changed". */
		notice?: Snippet;
		/** The card's content. */
		children: Snippet;
	}
	let { title, description, notice, children }: Props = $props();
</script>

<svelte:head>
	<title>{m.page_title({ page: title })}</title>
</svelte:head>

<main class="flex min-h-dvh flex-col items-center justify-center gap-stack p-gutter">
	{#if notice}<div class="w-full max-w-sm">{@render notice()}</div>{/if}
	<Card.Root class="w-full max-w-sm">
		<Card.Header>
			<h1 class="text-heading">{title}</h1>
			{#if description}<Card.Description>{description}</Card.Description>{/if}
		</Card.Header>
		{@render children()}
	</Card.Root>
</main>

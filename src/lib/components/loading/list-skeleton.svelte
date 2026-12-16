<!--
@component
Stands in for a list of Items while it loads, with or without an avatar, description and button.
For a table, use a Table skeleton; for a grid of cards, a Card skeleton; for one person or thing
at the top of a page, a Profile skeleton. Use it only in the `skeleton` snippet of a Slow
section.
-->

<script lang="ts">
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { Skeleton, SkeletonText } from '#lib/components/ui/skeleton/index.js';

	// The placeholder for a list of small outlined Items, as the notes page shows. It is built from
	// the same Item parts, so each row is as tall as a real one.
	interface Props {
		/** How many rows the list usually has. */
		rows?: number;
		/** Whether each item has a description under its title. */
		description?: boolean;
		/** Whether each item starts with an Avatar, as a list of people does. */
		avatar?: boolean;
		/** Whether each item has a small button at its end. */
		action?: boolean;
	}
	let { rows = 3, description = true, avatar = false, action = false }: Props = $props();

	// Uneven, as text is, and the same each time. Shares of the row, not fixed widths, which would
	// push the button onto a line of its own where the row is narrow.
	const widths = ['w-1/2', 'w-2/3', 'w-1/3'];
</script>

<Item.Group class="gap-2">
	{#each { length: rows }, row}
		<Item.Root variant="outline" size="sm" role="listitem">
			{#if avatar}
				<Item.Media>
					<Avatar.Root><Skeleton class="size-full rounded-full" /></Avatar.Root>
				</Item.Media>
			{/if}
			<Item.Content>
				<Item.Title class="w-full"><SkeletonText class={widths[row % widths.length]} /></Item.Title>
				{#if description}
					<Item.Description><SkeletonText class="w-1/4" /></Item.Description>
				{/if}
			</Item.Content>
			{#if action}
				<Item.Actions><Skeleton class="h-8 w-16" /></Item.Actions>
			{/if}
		</Item.Root>
	{/each}
</Item.Group>

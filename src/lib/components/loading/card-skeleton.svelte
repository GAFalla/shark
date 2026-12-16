<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import { Skeleton, SkeletonText } from '#lib/components/ui/skeleton/index.js';

	// The placeholder for one Card. For several, repeat it in the same grid as the real cards.
	interface Props {
		/** Whether the card starts with a picture, shown as `aspect-video`. */
		image?: boolean;
		/** Whether there is a description under the title. */
		description?: boolean;
		/** How many lines of text it has. Clamp the real text to as many, such as `line-clamp-2`. */
		lines?: number;
		/** Whether the card ends with a button. */
		action?: boolean;
	}
	let { image = false, description = true, lines = 2, action = false }: Props = $props();
</script>

<Card.Root class={{ 'pt-0': image }}>
	{#if image}<Skeleton class="aspect-video w-full rounded-none" />{/if}
	<Card.Header>
		<Card.Title><SkeletonText class="w-1/2" /></Card.Title>
		{#if description}
			<Card.Description><SkeletonText class="w-2/3" /></Card.Description>
		{/if}
	</Card.Header>
	{#if lines}
		<Card.Content>
			<p class="text-body">
				{#each { length: lines }, line}
					<!-- The last line of a paragraph rarely fills it. -->
					<SkeletonText class={line === lines - 1 ? 'w-3/4' : 'w-full'} />
				{/each}
			</p>
		</Card.Content>
	{/if}
	{#if action}
		<Card.Footer><Skeleton class="h-9 w-20" /></Card.Footer>
	{/if}
</Card.Root>

<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as HoverCard from '#lib/components/ui/hover-card/index.js';

	const { Story } = defineMeta({
		title: 'UI/Hover card',
		component: HoverCard.Root,
		tags: ['autodocs']
	});

	const sides = ['top', 'right', 'bottom', 'left'] as const;
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		// The trigger is a link that bits-ui gives the button role, since it opens the card.
		const trigger = within(canvasElement).getByRole('button', { name: 'Ada Lovelace' });
		await expect(getComputedStyle(trigger).cursor).toBe('pointer');
		await userEvent.hover(trigger);
		// The card fades in, so wait for the open animation to finish.
		await waitFor(() => expect(screen.getByText('Joined in March 2024')).toBeVisible());
	}}
>
	{#snippet template()}
		<HoverCard.Root openDelay={0} closeDelay={100}>
			<HoverCard.Trigger href="#">
				{#snippet child({ props })}
					<Button {...props} variant="link">Ada Lovelace</Button>
				{/snippet}
			</HoverCard.Trigger>
			<HoverCard.Content class="flex gap-3">
				<Avatar.Root>
					<Avatar.Fallback>AL</Avatar.Fallback>
				</Avatar.Root>
				<div class="flex flex-col gap-1">
					<p class="text-body font-medium">Ada Lovelace</p>
					<p class="text-body">Owner of the Analytical Engine workspace.</p>
					<p class="text-caption text-muted-foreground">Joined in March 2024</p>
				</div>
			</HoverCard.Content>
		</HoverCard.Root>
	{/snippet}
</Story>

<Story name="Sides">
	{#snippet template()}
		<div class="flex flex-wrap gap-3 p-16">
			{#each sides as side (side)}
				<HoverCard.Root openDelay={0}>
					<HoverCard.Trigger href="#">
						{#snippet child({ props })}
							<Button {...props} variant="outline">{side}</Button>
						{/snippet}
					</HoverCard.Trigger>
					<HoverCard.Content {side} class="w-48">
						<p class="text-body">Opens on the {side}.</p>
					</HoverCard.Content>
				</HoverCard.Root>
			{/each}
		</div>
	{/snippet}
</Story>

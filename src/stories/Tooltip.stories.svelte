<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, screen, userEvent, waitFor } from 'storybook/test';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';

	const { Story } = defineMeta({
		title: 'UI/Tooltip',
		component: Tooltip.Root,
		tags: ['autodocs']
	});
</script>

<Story
	name="Default"
	play={async () => {
		// Keyboard focus opens the tooltip, as hovering does.
		await userEvent.tab();
		await waitFor(() => expect(screen.getByText('Move to the archive')).toBeVisible());
	}}
>
	{#snippet template()}
		<Tooltip.Provider delayDuration={0}>
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="outline">Archive</Button>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content>Move to the archive</Tooltip.Content>
			</Tooltip.Root>
		</Tooltip.Provider>
	{/snippet}
</Story>

<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';

	const { Story } = defineMeta({
		title: 'UI/Sheet',
		component: Sheet.Root,
		tags: ['autodocs']
	});
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: 'Open filters' }));
		const sheet = await screen.findByRole('dialog');
		// The sheet slides in, so wait for the open animation to finish.
		await waitFor(() => expect(within(sheet).getByText('Filters')).toBeVisible());
	}}
>
	{#snippet template()}
		<Sheet.Root>
			<Sheet.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="outline">Open filters</Button>
				{/snippet}
			</Sheet.Trigger>
			<Sheet.Content>
				<Sheet.Header>
					<Sheet.Title>Filters</Sheet.Title>
					<Sheet.Description>Narrow down what is shown in the list.</Sheet.Description>
				</Sheet.Header>
				<Sheet.Footer>
					<Sheet.Close>
						{#snippet child({ props })}
							<Button {...props}>Done</Button>
						{/snippet}
					</Sheet.Close>
				</Sheet.Footer>
			</Sheet.Content>
		</Sheet.Root>
	{/snippet}
</Story>

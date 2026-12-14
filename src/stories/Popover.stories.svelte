<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';

	const { Story } = defineMeta({
		title: 'UI/Popover',
		component: Popover.Root,
		tags: ['autodocs']
	});

	const aligns = ['start', 'center', 'end'] as const;
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: 'Share' }));
		const popover = await screen.findByRole('dialog');
		// The popover fades in, so wait for the open animation to finish.
		await waitFor(() => expect(within(popover).getByText('Share this note')).toBeVisible());
		const close = within(popover).getByRole('button', { name: 'Done' });
		await expect(getComputedStyle(close).cursor).toBe('pointer');
		await userEvent.click(close);
		await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
	}}
>
	{#snippet template()}
		<Popover.Root>
			<Popover.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="outline">Share</Button>
				{/snippet}
			</Popover.Trigger>
			<Popover.Content align="start">
				<Popover.Header>
					<Popover.Title>Share this note</Popover.Title>
					<Popover.Description>Everyone in the workspace can already read it.</Popover.Description>
				</Popover.Header>
				<div class="flex flex-col gap-2">
					<Label for="popover-link">Link</Label>
					<Input id="popover-link" readonly value="/notes/0193" />
				</div>
				<Popover.Close>
					{#snippet child({ props })}
						<Button {...props} size="sm" class="self-end">Done</Button>
					{/snippet}
				</Popover.Close>
			</Popover.Content>
		</Popover.Root>
	{/snippet}
</Story>

<Story name="Alignment">
	{#snippet template()}
		<div class="flex flex-wrap gap-3">
			{#each aligns as align (align)}
				<Popover.Root>
					<Popover.Trigger>
						{#snippet child({ props })}
							<Button {...props} variant="outline">Align {align}</Button>
						{/snippet}
					</Popover.Trigger>
					<Popover.Content {align} class="w-48">
						<Popover.Header>
							<Popover.Title>Aligned to the {align}</Popover.Title>
						</Popover.Header>
					</Popover.Content>
				</Popover.Root>
			{/each}
		</div>
	{/snippet}
</Story>

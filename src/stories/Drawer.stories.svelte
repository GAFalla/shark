<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Drawer from '#lib/components/ui/drawer/index.js';

	const { Story } = defineMeta({
		title: 'UI/Drawer',
		component: Drawer.Root,
		tags: ['autodocs']
	});

	const directions = ['top', 'right', 'bottom', 'left'] as const;
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: 'Move note' }));
		const drawer = await screen.findByRole('dialog');
		// The drawer slides in, so wait for the open animation to finish.
		await waitFor(() => expect(within(drawer).getByText('Move this note')).toBeVisible());
		const cancel = within(drawer).getByRole('button', { name: 'Cancel' });
		await expect(getComputedStyle(cancel).cursor).toBe('pointer');
	}}
>
	{#snippet template()}
		<Drawer.Root>
			<Drawer.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="outline">Move note</Button>
				{/snippet}
			</Drawer.Trigger>
			<Drawer.Content>
				<div class="mx-auto flex w-full max-w-sm flex-col">
					<Drawer.Header>
						<Drawer.Title>Move this note</Drawer.Title>
						<Drawer.Description>It will be shown in the workspace you pick.</Drawer.Description>
					</Drawer.Header>
					<Drawer.Footer>
						<Button>Move</Button>
						<Drawer.Close>
							{#snippet child({ props })}
								<Button {...props} variant="outline">Cancel</Button>
							{/snippet}
						</Drawer.Close>
					</Drawer.Footer>
				</div>
			</Drawer.Content>
		</Drawer.Root>
	{/snippet}
</Story>

<Story name="Directions">
	{#snippet template()}
		<div class="flex flex-wrap gap-3">
			{#each directions as direction (direction)}
				<Drawer.Root {direction}>
					<Drawer.Trigger>
						{#snippet child({ props })}
							<Button {...props} variant="outline">From the {direction}</Button>
						{/snippet}
					</Drawer.Trigger>
					<Drawer.Content>
						<Drawer.Header>
							<Drawer.Title>From the {direction}</Drawer.Title>
							<Drawer.Description>This drawer opens from the {direction}.</Drawer.Description>
						</Drawer.Header>
						<Drawer.Footer>
							<Drawer.Close>
								{#snippet child({ props })}
									<Button {...props} variant="outline">Close</Button>
								{/snippet}
							</Drawer.Close>
						</Drawer.Footer>
					</Drawer.Content>
				</Drawer.Root>
			{/each}
		</div>
	{/snippet}
</Story>

<!-- A drawer opened from a drawer. One level is the most people can keep track of; if you need
	this, consider a page instead. -->
<Story
	name="Nested"
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: 'Settings' }));
		const outer = await screen.findByRole('dialog');
		await waitFor(() => expect(within(outer).getByText('Workspace settings')).toBeVisible());
		await userEvent.click(within(outer).getByRole('button', { name: 'Danger zone' }));
		await waitFor(() => expect(screen.getByText('Delete the workspace')).toBeVisible());
	}}
>
	{#snippet template()}
		<Drawer.Root direction="right">
			<Drawer.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="outline">Settings</Button>
				{/snippet}
			</Drawer.Trigger>
			<Drawer.Content>
				<Drawer.Header>
					<Drawer.Title>Workspace settings</Drawer.Title>
					<Drawer.Description>The name and members of this workspace.</Drawer.Description>
				</Drawer.Header>
				<Drawer.Footer>
					<Drawer.NestedRoot direction="right">
						<Drawer.Trigger>
							{#snippet child({ props })}
								<Button {...props} variant="outline">Danger zone</Button>
							{/snippet}
						</Drawer.Trigger>
						<Drawer.Content>
							<Drawer.Header>
								<Drawer.Title>Delete the workspace</Drawer.Title>
								<Drawer.Description>
									The settings drawer stays open behind this one.
								</Drawer.Description>
							</Drawer.Header>
							<Drawer.Footer>
								<Drawer.Close>
									{#snippet child({ props })}
										<Button {...props} variant="outline">Back</Button>
									{/snippet}
								</Drawer.Close>
							</Drawer.Footer>
						</Drawer.Content>
					</Drawer.NestedRoot>
					<Drawer.Close>
						{#snippet child({ props })}
							<Button {...props} variant="outline">Close</Button>
						{/snippet}
					</Drawer.Close>
				</Drawer.Footer>
			</Drawer.Content>
		</Drawer.Root>
	{/snippet}
</Story>

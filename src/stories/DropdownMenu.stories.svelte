<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';

	const { Story } = defineMeta({
		title: 'UI/Dropdown menu',
		component: DropdownMenu.Root,
		tags: ['autodocs']
	});
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: 'Options' }));
		const menu = await screen.findByRole('menu');
		// The menu fades in, so wait for the open animation to finish.
		await waitFor(() =>
			expect(within(menu).getByRole('menuitem', { name: 'Rename' })).toBeVisible()
		);
		// Menu items show the pointing hand too (src/routes/layout.css).
		const item = within(menu).getByRole('menuitem', { name: 'Rename' });
		await expect(getComputedStyle(item).cursor).toBe('pointer');
	}}
>
	{#snippet template()}
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="outline">Options</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="start">
				<DropdownMenu.Group>
					<DropdownMenu.Label>Project</DropdownMenu.Label>
					<DropdownMenu.Item>Rename</DropdownMenu.Item>
					<DropdownMenu.Item>Duplicate</DropdownMenu.Item>
				</DropdownMenu.Group>
				<DropdownMenu.Separator />
				<DropdownMenu.Item variant="destructive">Delete</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	{/snippet}
</Story>

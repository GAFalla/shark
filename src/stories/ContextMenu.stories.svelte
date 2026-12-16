<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import * as ContextMenu from '#lib/components/ui/context-menu/index.js';

	const { Story } = defineMeta({
		title: 'UI/Context menu',
		component: ContextMenu.Root,
		tags: ['autodocs']
	});
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const area = within(canvasElement).getByText('Right-click here');
		await userEvent.pointer({ keys: '[MouseRight>]', target: area });
		const menu = await screen.findByRole('menu');
		// The menu fades in, so wait for the open animation to finish.
		await waitFor(() => expect(within(menu).getByRole('menuitem', { name: /Copy/ })).toBeVisible());
		// Every kind of item shows the pointing hand (src/routes/layout.css).
		for (const item of [
			within(menu).getByRole('menuitem', { name: /Copy/ }),
			within(menu).getByRole('menuitemcheckbox', { name: 'Show word count' }),
			within(menu).getByRole('menuitemradio', { name: 'Comfortable' })
		]) {
			await expect(getComputedStyle(item).cursor).toBe('pointer');
		}
		// A disabled item keeps the default cursor.
		const disabled = within(menu).getByRole('menuitem', { name: /Paste/ });
		await expect(getComputedStyle(disabled).cursor).not.toBe('pointer');
	}}
>
	{#snippet template()}
		<ContextMenu.Root>
			<ContextMenu.Trigger
				class="flex h-40 w-72 items-center justify-center rounded-lg border border-dashed border-border text-body text-muted-foreground"
			>
				Right-click here
			</ContextMenu.Trigger>
			<ContextMenu.Content class="w-56">
				<ContextMenu.Label>Note</ContextMenu.Label>
				<ContextMenu.Item>
					Copy
					<ContextMenu.Shortcut>⌘C</ContextMenu.Shortcut>
				</ContextMenu.Item>
				<ContextMenu.Item disabled>
					Paste
					<ContextMenu.Shortcut>⌘V</ContextMenu.Shortcut>
				</ContextMenu.Item>
				<ContextMenu.Sub>
					<ContextMenu.SubTrigger>Move to</ContextMenu.SubTrigger>
					<ContextMenu.SubContent class="w-48">
						<ContextMenu.Item>Personal</ContextMenu.Item>
						<ContextMenu.Item>Analytical Engine</ContextMenu.Item>
					</ContextMenu.SubContent>
				</ContextMenu.Sub>
				<ContextMenu.Separator />
				<ContextMenu.CheckboxItem checked>Show word count</ContextMenu.CheckboxItem>
				<ContextMenu.CheckboxItem>Show authors</ContextMenu.CheckboxItem>
				<ContextMenu.Separator />
				<ContextMenu.RadioGroup value="comfortable">
					<ContextMenu.GroupHeading>Spacing</ContextMenu.GroupHeading>
					<ContextMenu.RadioItem value="compact">Compact</ContextMenu.RadioItem>
					<ContextMenu.RadioItem value="comfortable">Comfortable</ContextMenu.RadioItem>
				</ContextMenu.RadioGroup>
				<ContextMenu.Separator />
				<ContextMenu.Item variant="destructive">
					Delete
					<ContextMenu.Shortcut>⌫</ContextMenu.Shortcut>
				</ContextMenu.Item>
			</ContextMenu.Content>
		</ContextMenu.Root>
	{/snippet}
</Story>

<Story
	name="Inset"
	play={async ({ canvasElement }) => {
		const area = within(canvasElement).getByText('Right-click here');
		await userEvent.pointer({ keys: '[MouseRight>]', target: area });
		const menu = await screen.findByRole('menu');
		await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Back' })).toBeVisible());
	}}
>
	{#snippet template()}
		<ContextMenu.Root>
			<ContextMenu.Trigger
				class="flex h-40 w-72 items-center justify-center rounded-lg border border-dashed border-border text-body text-muted-foreground"
			>
				Right-click here
			</ContextMenu.Trigger>
			<ContextMenu.Content class="w-56">
				<ContextMenu.Group>
					<ContextMenu.GroupHeading inset>Page</ContextMenu.GroupHeading>
					<ContextMenu.Item inset>Back</ContextMenu.Item>
					<ContextMenu.Item inset>Reload</ContextMenu.Item>
				</ContextMenu.Group>
				<ContextMenu.Separator />
				<ContextMenu.CheckboxItem checked>Show the sidebar</ContextMenu.CheckboxItem>
			</ContextMenu.Content>
		</ContextMenu.Root>
	{/snippet}
</Story>

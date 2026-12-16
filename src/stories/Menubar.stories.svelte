<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import * as Menubar from '#lib/components/ui/menubar/index.js';

	const { Story } = defineMeta({
		title: 'UI/Menubar',
		component: Menubar.Root,
		tags: ['autodocs']
	});
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const file = within(canvasElement).getByRole('menuitem', { name: 'File' });
		await expect(getComputedStyle(file).cursor).toBe('pointer');
		await userEvent.click(file);
		const menu = await screen.findByRole('menu');
		// The menu fades in, so wait for the open animation to finish.
		await waitFor(() =>
			expect(within(menu).getByRole('menuitem', { name: /New note/ })).toBeVisible()
		);
		const item = within(menu).getByRole('menuitem', { name: /New note/ });
		await expect(getComputedStyle(item).cursor).toBe('pointer');
		// Arrow keys move to the next menu in the bar.
		await userEvent.keyboard('{ArrowRight}');
		await waitFor(() =>
			expect(screen.getByRole('menuitemcheckbox', { name: 'Show word count' })).toBeVisible()
		);
		const checkbox = screen.getByRole('menuitemcheckbox', { name: 'Show word count' });
		await expect(getComputedStyle(checkbox).cursor).toBe('pointer');
	}}
>
	{#snippet template()}
		<Menubar.Root>
			<Menubar.Menu>
				<Menubar.Trigger>File</Menubar.Trigger>
				<Menubar.Content>
					<Menubar.Item>
						New note
						<Menubar.Shortcut>⌘N</Menubar.Shortcut>
					</Menubar.Item>
					<Menubar.Item disabled>
						Open recent
						<Menubar.Shortcut>⌘O</Menubar.Shortcut>
					</Menubar.Item>
					<Menubar.Separator />
					<Menubar.Sub>
						<Menubar.SubTrigger>Share</Menubar.SubTrigger>
						<Menubar.SubContent>
							<Menubar.Item>Copy link</Menubar.Item>
							<Menubar.Item>Email a copy</Menubar.Item>
						</Menubar.SubContent>
					</Menubar.Sub>
					<Menubar.Separator />
					<Menubar.Item variant="destructive">Delete</Menubar.Item>
				</Menubar.Content>
			</Menubar.Menu>
			<Menubar.Menu>
				<Menubar.Trigger>View</Menubar.Trigger>
				<Menubar.Content>
					<Menubar.CheckboxItem checked>Show word count</Menubar.CheckboxItem>
					<Menubar.CheckboxItem>Show authors</Menubar.CheckboxItem>
					<Menubar.Separator />
					<Menubar.Item inset>Full screen</Menubar.Item>
				</Menubar.Content>
			</Menubar.Menu>
			<Menubar.Menu>
				<Menubar.Trigger>Sort</Menubar.Trigger>
				<Menubar.Content>
					<Menubar.Label>Sort notes by</Menubar.Label>
					<Menubar.RadioGroup value="newest">
						<Menubar.RadioItem value="newest">Newest first</Menubar.RadioItem>
						<Menubar.RadioItem value="oldest">Oldest first</Menubar.RadioItem>
						<Menubar.RadioItem value="author">Author</Menubar.RadioItem>
					</Menubar.RadioGroup>
					<Menubar.Separator />
					<Menubar.Group>
						<Menubar.GroupHeading>Group</Menubar.GroupHeading>
						<Menubar.Item>By week</Menubar.Item>
						<Menubar.Item>By month</Menubar.Item>
					</Menubar.Group>
				</Menubar.Content>
			</Menubar.Menu>
		</Menubar.Root>
	{/snippet}
</Story>

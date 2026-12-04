<script module lang="ts">
	import type { ComponentProps } from 'svelte';
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import WorkspaceSwitcher from '#lib/components/app/workspace-switcher.svelte';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';

	const { Story } = defineMeta({
		title: 'App/Workspace switcher',
		component: WorkspaceSwitcher
	});

	const own = {
		id: '01a23c2d-0000-7000-8000-00000000000a',
		name: "Ada's workspace",
		current: true
	};
	const team = { id: '01a23c2d-0000-7000-8000-00000000000b', name: 'Acme', current: false };

	const canLeave = { canLeave: true };
	const onlyWorkspace = { canLeave: false, blocker: 'only-workspace' as const };
	const lastOwner = { canLeave: false, blocker: 'last-owner' as const };
</script>

{#snippet inSidebar(args: ComponentProps<typeof WorkspaceSwitcher>)}
	<Sidebar.Provider>
		<Sidebar.Menu class="w-64">
			<Sidebar.MenuItem>
				<WorkspaceSwitcher {...args} />
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Provider>
{/snippet}

<Story
	name="One workspace"
	args={{ workspaces: [own], canCreate: true, leave: onlyWorkspace }}
	template={inSidebar}
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByText("Ada's workspace")).toBeVisible();
		await userEvent.click(canvas.getByRole('button', { name: /Switch workspace/ }));
		const menu = await screen.findByRole('menu');
		// The menu fades in, so wait for the open animation to finish.
		await waitFor(() =>
			expect(within(menu).getByRole('menuitem', { name: 'New workspace' })).toBeVisible()
		);
	}}
/>

<Story
	name="Several workspaces"
	args={{ workspaces: [own, team], canCreate: true, leave: canLeave }}
	template={inSidebar}
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: /Switch workspace/ }));
		const menu = await screen.findByRole('menu');
		await waitFor(() =>
			expect(within(menu).getByRole('menuitemradio', { name: "Ada's workspace" })).toBeChecked()
		);
		await expect(within(menu).getByRole('menuitemradio', { name: 'Acme' })).not.toBeChecked();
	}}
/>

<Story
	name="Creating not allowed"
	args={{ workspaces: [own, team], canCreate: false, leave: lastOwner }}
	template={inSidebar}
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: /Switch workspace/ }));
		const menu = await screen.findByRole('menu');
		await waitFor(() =>
			expect(within(menu).getByRole('menuitemradio', { name: 'Acme' })).toBeVisible()
		);
		await expect(within(menu).queryByRole('menuitem', { name: 'New workspace' })).toBeNull();
	}}
/>

<Story
	name="Leaving"
	args={{ workspaces: [own, team], canCreate: true, leave: canLeave }}
	template={inSidebar}
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: /Switch workspace/ }));
		const menu = await screen.findByRole('menu');
		const item = await within(menu).findByRole('menuitem', { name: 'Leave workspace' });
		await waitFor(() => expect(item).toBeVisible());
		await userEvent.click(item);
		const dialog = await screen.findByRole('alertdialog');
		await waitFor(() => expect(within(dialog).getByText("Leave Ada's workspace?")).toBeVisible());
		await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
	}}
/>

<Story
	name="Cannot leave"
	args={{ workspaces: [own, team], canCreate: true, leave: lastOwner }}
	template={inSidebar}
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: /Switch workspace/ }));
		const menu = await screen.findByRole('menu');
		const item = await within(menu).findByRole('menuitem', { name: 'Leave workspace' });
		await expect(item).toHaveAttribute('aria-disabled', 'true');
		await expect(item).toHaveAccessibleDescription(
			'You are its only owner. Make someone else an owner first.'
		);
	}}
/>

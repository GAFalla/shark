<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import type { ComponentProps } from 'svelte';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import WorkspaceSwitcher from '#lib/components/app/workspace-switcher.svelte';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';

	const { Story } = defineMeta({
		title: 'App/Workspace switcher',
		component: WorkspaceSwitcher,
		tags: ['autodocs'],
		// In a frame on the docs page, where its test opens the menu. Only one story is there: each
		// menu that opens takes the focus, and the page would jump to it.
		parameters: { docs: { story: { inline: false, height: '400px' } } }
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
	tags={['!autodocs']}
	args={{ workspaces: [own], canCreate: true, leave: onlyWorkspace }}
	template={inSidebar}
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByText("Ada's workspace")).toBeVisible();
		await userEvent.click(canvas.getByRole('button', { name: /Switch workspace/ }));
		const menu = await screen.findByRole('menu');
		// The menu fades in, so wait for the open animation to finish.
		await waitFor(() =>
			expect(within(menu).getByRole('menuitem', { name: m.workspace_new() })).toBeVisible()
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

<!-- When `usersMayCreateWorkspaces` is false, "New workspace" is not offered at all. -->
<Story
	name="Creating not allowed"
	tags={['!autodocs']}
	args={{ workspaces: [own, team], canCreate: false, leave: lastOwner }}
	template={inSidebar}
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: /Switch workspace/ }));
		const menu = await screen.findByRole('menu');
		await waitFor(() =>
			expect(within(menu).getByRole('menuitemradio', { name: 'Acme' })).toBeVisible()
		);
		await expect(within(menu).queryByRole('menuitem', { name: m.workspace_new() })).toBeNull();
	}}
/>

<Story
	name="Leaving"
	tags={['!autodocs']}
	args={{ workspaces: [own, team], canCreate: true, leave: canLeave }}
	template={inSidebar}
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: /Switch workspace/ }));
		const menu = await screen.findByRole('menu');
		const item = await within(menu).findByRole('menuitem', { name: m.workspace_leave() });
		await waitFor(() => expect(item).toBeVisible());
		await userEvent.click(item);
		const dialog = await screen.findByRole('alertdialog');
		await waitFor(() =>
			expect(
				within(dialog).getByText(m.workspace_leave_title({ workspace: "Ada's workspace" }))
			).toBeVisible()
		);
		await userEvent.click(within(dialog).getByRole('button', { name: m.confirm_go_back() }));
	}}
/>

<!-- The item stays, switched off, and says why, so people know what to do first. -->
<Story
	name="Cannot leave"
	tags={['!autodocs']}
	args={{ workspaces: [own, team], canCreate: true, leave: lastOwner }}
	template={inSidebar}
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: /Switch workspace/ }));
		const menu = await screen.findByRole('menu');
		const item = await within(menu).findByRole('menuitem', { name: m.workspace_leave() });
		await expect(item).toHaveAttribute('aria-disabled', 'true');
		await expect(item).toHaveAccessibleDescription(m.workspace_leave_blocked_last_owner());
	}}
/>

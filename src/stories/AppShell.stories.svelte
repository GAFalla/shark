<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import AdminConsoleShell from '#lib/components/app/admin-console-shell.svelte';
	import AppShell from '#lib/components/app/app-shell.svelte';
	import WorkspaceShell from '#lib/components/app/workspace-shell.svelte';

	// The frame of every signed-in page, as each part of the app fills it in: a workspace's pages
	// (workspace-shell.svelte) and the admin console (admin-console-shell.svelte).
	const { Story } = defineMeta({
		title: 'App/App shell',
		component: AppShell,
		parameters: { layout: 'fullscreen' }
	});

	// A member: the sections an owner or admin also sees are left out.
	const user = {
		name: 'Ada Tester',
		email: 'ada@example.com',
		isStaff: false,
		sections: ['/(app)', '/(app)/notes', '/(app)/members'],
		workspace: { name: "Ada Tester's workspace" }
	};
	const workspaces = {
		list: [
			{ id: '01a23c2d-0000-7000-8000-00000000000a', name: "Ada Tester's workspace", current: true }
		],
		canCreate: true,
		leave: { canLeave: false, blocker: 'only-workspace' as const }
	};

	/** Opens the account menu and waits for it to finish fading in. */
	async function openAccountMenu(canvasElement: HTMLElement) {
		await userEvent.click(
			within(canvasElement).getByRole('button', { name: /Account Ada Tester/ })
		);
		const menu = await screen.findByRole('menu');
		await waitFor(() =>
			expect(within(menu).getByRole('menuitem', { name: 'Sign out' })).toBeVisible()
		);
		return within(menu);
	}
</script>

<Story
	name="In a workspace"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole('button', { name: /Switch workspace/ })).toBeVisible();
		await expect(canvas.getByRole('link', { name: 'Notes' })).toBeVisible();
		// Only owners and admins see the activity page.
		await expect(canvas.queryByRole('link', { name: 'Activity' })).not.toBeInTheDocument();

		const menu = await openAccountMenu(canvasElement);
		await expect(menu.queryByRole('menuitem', { name: 'Admin console' })).not.toBeInTheDocument();
	}}
>
	{#snippet template()}
		<WorkspaceShell {user} theme="system" {workspaces}>
			<h1 class="text-heading">Home</h1>
			<p class="text-body text-muted-foreground">Page content goes here.</p>
		</WorkspaceShell>
	{/snippet}
</Story>

<Story
	name="In a workspace, as staff"
	play={async ({ canvasElement }) => {
		// The workspace's sidebar leads only to the workspace's pages, even for staff…
		await expect(
			within(canvasElement).queryByRole('link', { name: 'Users' })
		).not.toBeInTheDocument();

		// …and the admin console is in the account menu, since being staff is a role of the person.
		const menu = await openAccountMenu(canvasElement);
		await expect(menu.getByRole('menuitem', { name: 'Admin console' })).toBeVisible();
	}}
>
	{#snippet template()}
		<WorkspaceShell user={{ ...user, isStaff: true }} theme="system" {workspaces}>
			<h1 class="text-heading">Home</h1>
			<p class="text-body text-muted-foreground">Page content goes here.</p>
		</WorkspaceShell>
	{/snippet}
</Story>

<Story
	name="Admin console"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const consoleLinks = within(canvas.getByRole('navigation', { name: 'Admin console' }));
		await expect(consoleLinks.getByRole('link', { name: 'Users' })).toBeVisible();
		await expect(
			canvas.getByRole('link', { name: "Back to Ada Tester's workspace" })
		).toBeVisible();

		// The header only says where they are: it is not a control. And nothing here belongs to
		// a workspace: no switcher, and none of a workspace's pages.
		await expect(canvas.getByText('Admin console', { selector: 'span' })).toBeVisible();
		await expect(
			canvas.queryByRole('button', { name: /Switch workspace/ })
		).not.toBeInTheDocument();
		await expect(canvas.queryByRole('link', { name: 'Notes' })).not.toBeInTheDocument();
	}}
>
	{#snippet template()}
		<AdminConsoleShell {user} theme="system">
			<h1 class="text-heading">Users</h1>
			<p class="text-body text-muted-foreground">Page content goes here.</p>
		</AdminConsoleShell>
	{/snippet}
</Story>

<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import AppShell from '#lib/components/app/app-shell.svelte';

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
		sections: ['/(app)', '/(app)/notes', '/(app)/members']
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
	name="User"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole('link', { name: 'Notes' })).toBeVisible();
		// Only owners and admins see the activity page.
		await expect(canvas.queryByRole('link', { name: 'Activity' })).not.toBeInTheDocument();
		await expect(canvas.queryByRole('switch', { name: 'Staff area' })).not.toBeInTheDocument();
		await openAccountMenu(canvasElement);
	}}
>
	{#snippet template()}
		<AppShell {user} theme="system" {workspaces}>
			<h1 class="text-heading">Home</h1>
			<p class="text-body text-muted-foreground">Page content goes here.</p>
		</AppShell>
	{/snippet}
</Story>

<Story
	name="Staff"
	play={async ({ canvasElement }) => {
		// Staff turn staff mode on from the top bar; on a workspace's page it is off…
		const canvas = within(canvasElement);
		const staffMode = canvas.getByRole('switch', { name: 'Staff area' });
		await expect(staffMode).toBeVisible();
		await expect(staffMode).toHaveAttribute('aria-checked', 'false');
		await expect(canvas.getByRole('button', { name: /Switch workspace/ })).toBeVisible();

		// …and the staff pages are nowhere else: not in the sidebar or the account menu.
		await expect(canvas.queryByRole('link', { name: 'Users' })).not.toBeInTheDocument();
		await expect(canvas.queryByRole('link', { name: 'All notes' })).not.toBeInTheDocument();
		const menu = await openAccountMenu(canvasElement);
		await expect(menu.queryByRole('menuitem', { name: 'Staff area' })).not.toBeInTheDocument();
	}}
>
	{#snippet template()}
		<AppShell user={{ ...user, isStaff: true }} theme="system" {workspaces}>
			<h1 class="text-heading">Home</h1>
			<p class="text-body text-muted-foreground">Page content goes here.</p>
		</AppShell>
	{/snippet}
</Story>

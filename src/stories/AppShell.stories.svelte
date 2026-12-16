<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import AppShell from '#lib/components/app/app-shell.svelte';

	const { Story } = defineMeta({
		title: 'App/App shell',
		component: AppShell,
		tags: ['autodocs'],
		// Each story has a frame of its own on the docs page: the shell fills its page.
		parameters: { layout: 'fullscreen', docs: { story: { inline: false, height: '480px' } } }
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
</script>

<Story
	name="User"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole('link', { name: 'Notes' })).toBeVisible();
		// Only owners and admins see the activity page.
		await expect(canvas.queryByRole('link', { name: 'Activity' })).not.toBeInTheDocument();
		await expect(canvas.queryByRole('link', { name: 'Users' })).not.toBeInTheDocument();
		await expect(canvas.queryByRole('link', { name: 'All notes' })).not.toBeInTheDocument();

		await userEvent.click(canvas.getByRole('button', { name: /Account Ada Tester/ }));
		const menu = await screen.findByRole('menu');
		// The menu fades in, so wait for the open animation to finish.
		await waitFor(() =>
			expect(within(menu).getByRole('menuitem', { name: 'Sign out' })).toBeVisible()
		);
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
		await expect(within(canvasElement).getByRole('link', { name: 'Users' })).toBeVisible();
		await expect(within(canvasElement).getByRole('link', { name: 'All notes' })).toBeVisible();
	}}
>
	{#snippet template()}
		<AppShell user={{ ...user, isStaff: true }} theme="system" {workspaces}>
			<h1 class="text-heading">Home</h1>
			<p class="text-body text-muted-foreground">Page content goes here.</p>
		</AppShell>
	{/snippet}
</Story>

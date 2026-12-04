<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import AppShell from '#lib/components/app/app-shell.svelte';

	const { Story } = defineMeta({
		title: 'App/App shell',
		component: AppShell,
		parameters: { layout: 'fullscreen' }
	});

	const user = { name: 'Ada Tester', email: 'ada@example.com', isStaff: false };
	const workspaces = {
		list: [
			{ id: '01a23c2d-0000-7000-8000-00000000000a', name: "Ada Tester's workspace", current: true }
		],
		canCreate: true
	};
</script>

<Story
	name="User"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole('link', { name: 'Notes' })).toBeVisible();
		await expect(canvas.queryByRole('link', { name: 'Staff' })).not.toBeInTheDocument();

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
		await expect(within(canvasElement).getByRole('link', { name: 'Staff' })).toBeVisible();
	}}
>
	{#snippet template()}
		<AppShell user={{ ...user, isStaff: true }} theme="system" {workspaces}>
			<h1 class="text-heading">Home</h1>
			<p class="text-body text-muted-foreground">Page content goes here.</p>
		</AppShell>
	{/snippet}
</Story>

<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import AppShell from '#lib/components/app/app-shell.svelte';

	const { Story } = defineMeta({
		title: 'App/App shell',
		component: AppShell,
		parameters: { layout: 'fullscreen' }
	});

	const user = {
		name: 'Ada Tester',
		email: 'ada@example.com',
		isAdmin: false,
		workspace: { name: "Ada Tester's workspace" }
	};
</script>

<Story
	name="User"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole('link', { name: 'Notes' })).toBeVisible();
		await expect(canvas.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();

		await userEvent.click(canvas.getByRole('button', { name: /Account Ada Tester/ }));
		const menu = await screen.findByRole('menu');
		// The menu fades in, so wait for the open animation to finish.
		await waitFor(() =>
			expect(within(menu).getByRole('menuitem', { name: 'Sign out' })).toBeVisible()
		);
	}}
>
	{#snippet template()}
		<AppShell {user} theme="system">
			<h1 class="text-heading">Home</h1>
			<p class="text-body text-muted-foreground">Page content goes here.</p>
		</AppShell>
	{/snippet}
</Story>

<Story
	name="Admin"
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByRole('link', { name: 'Admin' })).toBeVisible();
	}}
>
	{#snippet template()}
		<AppShell user={{ ...user, isAdmin: true }} theme="system">
			<h1 class="text-heading">Home</h1>
			<p class="text-body text-muted-foreground">Page content goes here.</p>
		</AppShell>
	{/snippet}
</Story>

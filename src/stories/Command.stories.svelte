<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
	import FileTextIcon from '@lucide/svelte/icons/file-text';
	import SettingsIcon from '@lucide/svelte/icons/settings';
	import UserIcon from '@lucide/svelte/icons/user';
	import UsersIcon from '@lucide/svelte/icons/users';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Command from '#lib/components/ui/command/index.js';

	const { Story } = defineMeta({
		title: 'UI/Command',
		component: Command.Root,
		tags: ['autodocs']
	});

	let dialogOpen = $state(false);
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const option = canvas.getByRole('option', { name: /Profile/ });
		// Options show the pointing hand (src/routes/layout.css).
		await expect(getComputedStyle(option).cursor).toBe('pointer');
		// Typing filters the list, and the empty state shows when nothing matches.
		await userEvent.type(canvas.getByRole('combobox'), 'memb');
		await waitFor(() => expect(canvas.queryByRole('option', { name: /Profile/ })).toBeNull());
		await expect(canvas.getByRole('option', { name: 'Members' })).toBeVisible();
		await userEvent.type(canvas.getByRole('combobox'), 'xyz');
		await waitFor(() => expect(canvas.getByText('Nothing matches.')).toBeVisible());
		await userEvent.clear(canvas.getByRole('combobox'));
		await waitFor(() => expect(canvas.getByRole('option', { name: /Profile/ })).toBeVisible());
	}}
>
	{#snippet template()}
		<Command.Root
			label="Search for a page or a setting"
			class="max-w-md rounded-lg border border-border"
		>
			<Command.Input placeholder="Search…" />
			<!-- Empty goes beside the list, not in it: a listbox may hold only options and groups. -->
			<Command.Empty>Nothing matches.</Command.Empty>
			<Command.List>
				<Command.Group heading="Pages">
					<Command.LinkItem href="#">
						<FileTextIcon aria-hidden="true" />
						Notes
					</Command.LinkItem>
					<Command.LinkItem href="#">
						<UsersIcon aria-hidden="true" />
						Members
					</Command.LinkItem>
				</Command.Group>
				<Command.Separator />
				<Command.Group heading="Settings">
					<Command.Item>
						<UserIcon aria-hidden="true" />
						Profile
						<Command.Shortcut>⌘P</Command.Shortcut>
					</Command.Item>
					<Command.Item>
						<SettingsIcon aria-hidden="true" />
						Workspace
						<Command.Shortcut>⌘S</Command.Shortcut>
					</Command.Item>
					<Command.Item disabled>Billing</Command.Item>
				</Command.Group>
			</Command.List>
		</Command.Root>
	{/snippet}
</Story>

<!-- Ends with nothing matching, so the accessibility check sees the empty state. -->
<Story
	name="Nothing matches"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole('combobox'), 'xyz');
		await waitFor(() => expect(canvas.getByText('Nothing matches.')).toBeVisible());
		await expect(canvas.queryAllByRole('option')).toHaveLength(0);
	}}
>
	{#snippet template()}
		<Command.Root label="Search for a page" class="max-w-md rounded-lg border border-border">
			<Command.Input placeholder="Search…" />
			<Command.Empty>Nothing matches.</Command.Empty>
			<Command.List>
				<Command.Group heading="Pages">
					<Command.LinkItem href="#">Notes</Command.LinkItem>
					<Command.LinkItem href="#">Members</Command.LinkItem>
				</Command.Group>
			</Command.List>
		</Command.Root>
	{/snippet}
</Story>

<Story name="Loading">
	{#snippet template()}
		<Command.Root label="Search notes" class="max-w-md rounded-lg border border-border">
			<Command.Input placeholder="Search notes…" />
			<!-- Loading is a progress bar, which a listbox may not contain, so it goes beside the list.
			     While it loads, the list is busy: it has no options yet. -->
			<Command.Loading class="py-6 text-center text-body text-muted-foreground">
				Loading notes…
			</Command.Loading>
			<Command.List aria-busy="true" />
		</Command.Root>
	{/snippet}
</Story>

<Story
	name="Dialog"
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: 'Search' }));
		const dialog = await screen.findByRole('dialog');
		// The dialog fades in, so wait for the open animation to finish.
		await waitFor(() =>
			expect(within(dialog).getByRole('option', { name: /Profile/ })).toBeVisible()
		);
	}}
>
	{#snippet template()}
		<Button variant="outline" onclick={() => (dialogOpen = true)}>Search</Button>
		<Command.Dialog
			bind:open={dialogOpen}
			title="Search"
			description="Search for a page or a setting."
			label="Search for a page or a setting"
		>
			<Command.Input placeholder="Search…" />
			<Command.Empty>Nothing matches.</Command.Empty>
			<Command.List>
				<Command.Group heading="Settings">
					<Command.Item>
						<UserIcon aria-hidden="true" />
						Profile
					</Command.Item>
					<Command.Item>
						<SettingsIcon aria-hidden="true" />
						Workspace
					</Command.Item>
				</Command.Group>
			</Command.List>
		</Command.Dialog>
	{/snippet}
</Story>

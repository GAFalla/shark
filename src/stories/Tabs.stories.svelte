<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, within } from 'storybook/test';
	import AppWindowIcon from '@lucide/svelte/icons/app-window';
	import CodeIcon from '@lucide/svelte/icons/code';
	import * as Tabs from '#lib/components/ui/tabs/index.js';

	const { Story } = defineMeta({
		title: 'UI/Tabs',
		component: Tabs.Root,
		tags: ['autodocs']
	});

	const sections = [
		{ value: 'account', title: 'Account', body: 'Change your name and email address.' },
		{ value: 'password', title: 'Password', body: 'Change your password.' },
		{ value: 'notifications', title: 'Notifications', body: 'Choose which emails you get.' }
	];
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const tab = canvas.getByRole('tab', { name: 'Password' });
		// Tabs show the pointing hand too (src/routes/layout.css).
		await expect(getComputedStyle(tab).cursor).toBe('pointer');
		await userEvent.click(tab);
		await expect(tab).toHaveAttribute('aria-selected', 'true');
		await expect(canvas.getByRole('tabpanel')).toHaveTextContent('Change your password.');
	}}
>
	{#snippet template()}
		<Tabs.Root value="account" class="max-w-md">
			<Tabs.List>
				{#each sections as section (section.value)}
					<Tabs.Trigger value={section.value}>{section.title}</Tabs.Trigger>
				{/each}
			</Tabs.List>
			{#each sections as section (section.value)}
				<Tabs.Content value={section.value}>
					<p class="text-body text-muted-foreground">{section.body}</p>
				</Tabs.Content>
			{/each}
		</Tabs.Root>
	{/snippet}
</Story>

<Story
	name="Line"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const tab = canvas.getByRole('tab', { name: 'Password' });
		// Tabs show the pointing hand too (src/routes/layout.css).
		await expect(getComputedStyle(tab).cursor).toBe('pointer');
		await userEvent.click(tab);
		await expect(tab).toHaveAttribute('aria-selected', 'true');
		await expect(canvas.getByRole('tabpanel')).toHaveTextContent('Change your password.');
	}}
>
	{#snippet template()}
		<Tabs.Root value="account" class="max-w-md">
			<Tabs.List variant="line">
				{#each sections as section (section.value)}
					<Tabs.Trigger value={section.value}>{section.title}</Tabs.Trigger>
				{/each}
			</Tabs.List>
			{#each sections as section (section.value)}
				<Tabs.Content value={section.value}>
					<p class="text-body text-muted-foreground">{section.body}</p>
				</Tabs.Content>
			{/each}
		</Tabs.Root>
	{/snippet}
</Story>

<Story
	name="Vertical"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole('tablist')).toHaveAttribute('aria-orientation', 'vertical');
		canvas.getByRole('tab', { name: 'Account' }).focus();
		// Vertical tabs move with the up and down arrows.
		await userEvent.keyboard('{ArrowDown}');
		await expect(canvas.getByRole('tab', { name: 'Password' })).toHaveFocus();
	}}
>
	{#snippet template()}
		<Tabs.Root value="account" orientation="vertical" class="max-w-md">
			<Tabs.List variant="line">
				{#each sections as section (section.value)}
					<Tabs.Trigger value={section.value}>{section.title}</Tabs.Trigger>
				{/each}
			</Tabs.List>
			{#each sections as section (section.value)}
				<Tabs.Content value={section.value}>
					<p class="text-body text-muted-foreground">{section.body}</p>
				</Tabs.Content>
			{/each}
		</Tabs.Root>
	{/snippet}
</Story>

<Story
	name="Disabled tab"
	play={async ({ canvasElement }) => {
		const tab = within(canvasElement).getByRole('tab', { name: 'Billing' });
		await expect(tab).toBeDisabled();
		await expect(getComputedStyle(tab).cursor).not.toBe('pointer');
	}}
>
	{#snippet template()}
		<Tabs.Root value="account">
			<Tabs.List>
				<Tabs.Trigger value="account">Account</Tabs.Trigger>
				<Tabs.Trigger value="password">Password</Tabs.Trigger>
				<Tabs.Trigger value="billing" disabled>Billing</Tabs.Trigger>
			</Tabs.List>
			<Tabs.Content value="account">
				<p class="text-body text-muted-foreground">Change your name and email address.</p>
			</Tabs.Content>
		</Tabs.Root>
	{/snippet}
</Story>

<Story name="With icons">
	{#snippet template()}
		<Tabs.Root value="preview">
			<Tabs.List variant="line">
				<Tabs.Trigger value="preview">
					<AppWindowIcon />
					Preview
				</Tabs.Trigger>
				<Tabs.Trigger value="code">
					<CodeIcon />
					Code
				</Tabs.Trigger>
			</Tabs.List>
			<Tabs.Content value="preview">
				<p class="text-body text-muted-foreground">How the page looks.</p>
			</Tabs.Content>
			<Tabs.Content value="code">
				<p class="text-body text-muted-foreground">The markup behind it.</p>
			</Tabs.Content>
		</Tabs.Root>
	{/snippet}
</Story>

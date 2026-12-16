<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, userEvent, waitFor, within } from 'storybook/test';
	import * as NavigationMenu from '#lib/components/ui/navigation-menu/index.js';
	import { navigationMenuTriggerStyle } from '#lib/components/ui/navigation-menu/index.js';

	const { Story } = defineMeta({
		title: 'UI/Navigation menu',
		component: NavigationMenu.Root,
		tags: ['autodocs']
	});

	const guides = [
		{ title: 'Getting started', description: 'Make a workspace and invite your team.' },
		{ title: 'Writing notes', description: 'Add, edit and delete notes.' },
		{ title: 'Roles', description: 'What owners, admins and members may do.' }
	];
</script>

{#snippet menu(viewport: boolean)}
	<NavigationMenu.Root {viewport}>
		<NavigationMenu.List>
			<NavigationMenu.Item>
				<NavigationMenu.Trigger>Guides</NavigationMenu.Trigger>
				<NavigationMenu.Content>
					<ul class="grid w-80 gap-1">
						{#each guides as guide (guide.title)}
							<li>
								<NavigationMenu.Link href="#" class="flex-col items-start gap-1">
									<span class="text-body font-medium">{guide.title}</span>
									<span class="text-caption text-muted-foreground">{guide.description}</span>
								</NavigationMenu.Link>
							</li>
						{/each}
					</ul>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
			<NavigationMenu.Item>
				<NavigationMenu.Trigger>Help</NavigationMenu.Trigger>
				<NavigationMenu.Content>
					<ul class="grid w-48 gap-1">
						<li><NavigationMenu.Link href="#">Contact us</NavigationMenu.Link></li>
						<li><NavigationMenu.Link href="#">Status</NavigationMenu.Link></li>
					</ul>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
			<NavigationMenu.Item>
				<NavigationMenu.Link href="#" class={navigationMenuTriggerStyle()}>
					Pricing
				</NavigationMenu.Link>
			</NavigationMenu.Item>
			<NavigationMenu.Indicator />
		</NavigationMenu.List>
	</NavigationMenu.Root>
{/snippet}

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const trigger = canvas.getByRole('button', { name: 'Guides' });
		await expect(getComputedStyle(trigger).cursor).toBe('pointer');
		await userEvent.click(trigger);
		await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
		// The content zooms in, so wait for the open animation to finish.
		await waitFor(() => expect(canvas.getByRole('link', { name: /Writing notes/ })).toBeVisible());
	}}
>
	{#snippet template()}
		<div class="h-64">{@render menu(true)}</div>
	{/snippet}
</Story>

<!-- Each panel opens under its own link. With the viewport, they share one panel that changes
	size, which suits larger ones. -->
<Story
	name="Without viewport"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole('button', { name: 'Help' }));
		await waitFor(() => expect(canvas.getByRole('link', { name: 'Status' })).toBeVisible());
	}}
>
	{#snippet template()}
		<div class="h-64">{@render menu(false)}</div>
	{/snippet}
</Story>

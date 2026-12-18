<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, userEvent, within } from 'storybook/test';
	import HouseIcon from '@lucide/svelte/icons/house';
	import StickyNoteIcon from '@lucide/svelte/icons/sticky-note';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';

	const { Story } = defineMeta({
		title: 'UI/Sidebar',
		component: Sidebar.Root,
		tags: ['autodocs'],
		parameters: { layout: 'fullscreen' }
	});
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole('link', { name: 'Notes' })).toBeVisible();
		// The trigger collapses the sidebar and brings it back.
		await userEvent.click(canvas.getByRole('button', { name: m.ui_sidebar_toggle() }));
		await userEvent.click(canvas.getByRole('button', { name: m.ui_sidebar_toggle() }));
		await expect(canvas.getByRole('link', { name: 'Notes' })).toBeVisible();
	}}
>
	{#snippet template()}
		<Sidebar.Provider>
			<Sidebar.Root>
				<Sidebar.Header>
					<span class="px-2 text-subheading">Project</span>
				</Sidebar.Header>
				<Sidebar.Content>
					<Sidebar.Group>
						<Sidebar.GroupLabel>Pages</Sidebar.GroupLabel>
						<Sidebar.GroupContent>
							<Sidebar.Menu>
								<Sidebar.MenuItem>
									<Sidebar.MenuButton isActive>
										{#snippet child({ props })}
											<a href="#home" {...props}><HouseIcon /><span>Home</span></a>
										{/snippet}
									</Sidebar.MenuButton>
								</Sidebar.MenuItem>
								<Sidebar.MenuItem>
									<Sidebar.MenuButton>
										{#snippet child({ props })}
											<a href="#notes" {...props}><StickyNoteIcon /><span>Notes</span></a>
										{/snippet}
									</Sidebar.MenuButton>
								</Sidebar.MenuItem>
							</Sidebar.Menu>
						</Sidebar.GroupContent>
					</Sidebar.Group>
				</Sidebar.Content>
			</Sidebar.Root>
			<Sidebar.Inset>
				<header class="flex items-center gap-2 border-b border-border p-2">
					<Sidebar.Trigger />
				</header>
				<div class="p-gutter">
					<p class="text-body">Page content goes here.</p>
				</div>
			</Sidebar.Inset>
		</Sidebar.Provider>
	{/snippet}
</Story>

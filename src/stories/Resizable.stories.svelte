<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, within } from 'storybook/test';
	import * as Resizable from '#lib/components/ui/resizable/index.js';

	const { Story } = defineMeta({
		title: 'UI/Resizable',
		component: Resizable.PaneGroup,
		tags: ['autodocs']
	});
</script>

<Story
	name="Horizontal"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const [handle] = canvas.getAllByRole('separator');
		const pane = canvas.getByText('Sidebar').closest<HTMLElement>('[data-pane]');
		if (!pane) throw new Error('No pane');
		const before = pane.getBoundingClientRect().width;
		// The handle is reached with Tab and moves with the arrow keys.
		handle.focus();
		await expect(handle).toHaveFocus();
		await userEvent.keyboard('{ArrowRight}');
		await expect(pane.getBoundingClientRect().width).toBeGreaterThan(before);
	}}
>
	{#snippet template()}
		<Resizable.PaneGroup direction="horizontal" class="max-w-md rounded-lg border border-border">
			<Resizable.Pane defaultSize={40}>
				<div class="flex h-48 items-center justify-center p-6">
					<span class="text-body font-medium">Sidebar</span>
				</div>
			</Resizable.Pane>
			<Resizable.Handle />
			<Resizable.Pane defaultSize={60}>
				<Resizable.PaneGroup direction="vertical">
					<Resizable.Pane defaultSize={30}>
						<div class="flex h-full items-center justify-center p-6">
							<span class="text-body font-medium">Header</span>
						</div>
					</Resizable.Pane>
					<Resizable.Handle />
					<Resizable.Pane defaultSize={70}>
						<div class="flex h-full items-center justify-center p-6">
							<span class="text-body font-medium">Content</span>
						</div>
					</Resizable.Pane>
				</Resizable.PaneGroup>
			</Resizable.Pane>
		</Resizable.PaneGroup>
	{/snippet}
</Story>

<Story
	name="Vertical"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const handle = canvas.getByRole('separator');
		const pane = canvas.getByText('Header').closest<HTMLElement>('[data-pane]');
		if (!pane) throw new Error('No pane');
		const before = pane.getBoundingClientRect().height;
		handle.focus();
		await userEvent.keyboard('{ArrowDown}');
		await expect(pane.getBoundingClientRect().height).toBeGreaterThan(before);
	}}
>
	{#snippet template()}
		<Resizable.PaneGroup
			direction="vertical"
			class="min-h-48 max-w-md rounded-lg border border-border"
		>
			<Resizable.Pane defaultSize={30}>
				<div class="flex h-full items-center justify-center p-6">
					<span class="text-body font-medium">Header</span>
				</div>
			</Resizable.Pane>
			<Resizable.Handle />
			<Resizable.Pane defaultSize={70}>
				<div class="flex h-full items-center justify-center p-6">
					<span class="text-body font-medium">Content</span>
				</div>
			</Resizable.Pane>
		</Resizable.PaneGroup>
	{/snippet}
</Story>

<Story name="With handle">
	{#snippet template()}
		<div class="flex max-w-md flex-col gap-6">
			<Resizable.PaneGroup direction="horizontal" class="min-h-48 rounded-lg border border-border">
				<Resizable.Pane defaultSize={30}>
					<div class="flex h-full items-center justify-center p-6">
						<span class="text-body font-medium">Sidebar</span>
					</div>
				</Resizable.Pane>
				<Resizable.Handle withHandle />
				<Resizable.Pane defaultSize={70}>
					<div class="flex h-full items-center justify-center p-6">
						<span class="text-body font-medium">Content</span>
					</div>
				</Resizable.Pane>
			</Resizable.PaneGroup>
			<Resizable.PaneGroup direction="vertical" class="min-h-48 rounded-lg border border-border">
				<Resizable.Pane defaultSize={40}>
					<div class="flex h-full items-center justify-center p-6">
						<span class="text-body font-medium">Header</span>
					</div>
				</Resizable.Pane>
				<Resizable.Handle withHandle />
				<Resizable.Pane defaultSize={60}>
					<div class="flex h-full items-center justify-center p-6">
						<span class="text-body font-medium">Content</span>
					</div>
				</Resizable.Pane>
			</Resizable.PaneGroup>
		</div>
	{/snippet}
</Story>

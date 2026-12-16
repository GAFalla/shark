<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
	import ArchiveIcon from '@lucide/svelte/icons/archive';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import MinusIcon from '@lucide/svelte/icons/minus';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as ButtonGroup from '#lib/components/ui/button-group/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import * as NativeSelect from '#lib/components/ui/native-select/index.js';

	const orientations = ['horizontal', 'vertical'] as const;
	const sizes = [
		{ size: 'sm', icon: 'icon-sm' },
		{ size: 'default', icon: 'icon' },
		{ size: 'lg', icon: 'icon-lg' }
	] as const;

	// The group is a <div>, so its args cannot carry a button's click handler.
	const archive = fn();

	const { Story } = defineMeta({
		title: 'UI/Button group',
		component: ButtonGroup.Root,
		tags: ['autodocs'],
		argTypes: {
			orientation: { control: { type: 'select' }, options: orientations }
		}
	});
</script>

<Story
	name="Playground"
	args={{ orientation: 'horizontal' }}
	play={async ({ canvasElement }) => {
		archive.mockClear();
		const button = within(canvasElement).getByRole('button', { name: 'Archive' });
		await userEvent.click(button);
		await expect(archive).toHaveBeenCalledOnce();
		// Clickable things show the pointing hand (src/routes/layout.css).
		await expect(getComputedStyle(button).cursor).toBe('pointer');
	}}
>
	{#snippet template(args)}
		<ButtonGroup.Root aria-label="Note actions" {...args}>
			<Button variant="outline" onclick={archive}>Archive</Button>
			<Button variant="outline">Duplicate</Button>
			<Button variant="outline">Share</Button>
		</ButtonGroup.Root>
	{/snippet}
</Story>

<Story name="Orientation">
	{#snippet template()}
		<div class="flex items-start gap-6">
			{#each orientations as orientation (orientation)}
				<ButtonGroup.Root {orientation} aria-label="Zoom, {orientation}">
					<Button variant="outline" size="icon" aria-label="Zoom in"><PlusIcon /></Button>
					<Button variant="outline" size="icon" aria-label="Zoom out"><MinusIcon /></Button>
				</ButtonGroup.Root>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="Sizes">
	{#snippet template()}
		<div class="flex flex-col items-start gap-6">
			{#each sizes as { size, icon } (size)}
				<ButtonGroup.Root aria-label="Note actions, {size}">
					<Button variant="outline" {size}>Archive</Button>
					<Button variant="outline" {size}>Duplicate</Button>
					<Button variant="outline" size={icon} aria-label="New note"><PlusIcon /></Button>
				</ButtonGroup.Root>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="Separator">
	{#snippet template()}
		<ButtonGroup.Root aria-label="Clipboard">
			<Button variant="secondary" size="sm">Copy</Button>
			<ButtonGroup.Separator />
			<Button variant="secondary" size="sm">Paste</Button>
		</ButtonGroup.Root>
	{/snippet}
</Story>

<!-- The usual action, with less common versions of it in a menu. The second button has only an
	icon, so it needs an `aria-label`. -->
<Story
	name="Split"
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('button', { name: 'More ways to save' }));
		const menu = await screen.findByRole('menu');
		await waitFor(() =>
			expect(within(menu).getByRole('menuitem', { name: 'Save as copy' })).toBeVisible()
		);
	}}
>
	{#snippet template()}
		<ButtonGroup.Root aria-label="Save">
			<Button>Save</Button>
			<ButtonGroup.Separator />
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button {...props} size="icon" aria-label="More ways to save">
							<ChevronDownIcon />
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end">
					<DropdownMenu.Item>Save as copy</DropdownMenu.Item>
					<DropdownMenu.Item>Save as template</DropdownMenu.Item>
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		</ButtonGroup.Root>
	{/snippet}
</Story>

<Story name="Nested">
	{#snippet template()}
		<ButtonGroup.Root aria-label="Pages">
			<ButtonGroup.Root>
				<Button variant="outline" size="sm">1</Button>
				<Button variant="outline" size="sm">2</Button>
				<Button variant="outline" size="sm">3</Button>
			</ButtonGroup.Root>
			<ButtonGroup.Root>
				<Button variant="outline" size="sm">Previous</Button>
				<Button variant="outline" size="sm">Next</Button>
			</ButtonGroup.Root>
		</ButtonGroup.Root>
	{/snippet}
</Story>

<Story name="With text">
	{#snippet template()}
		<div class="flex flex-col items-start gap-4">
			<ButtonGroup.Root aria-label="Selection">
				<ButtonGroup.Text>3 selected</ButtonGroup.Text>
				<Button variant="outline"><ArchiveIcon data-icon="inline-start" />Archive</Button>
			</ButtonGroup.Root>
			<ButtonGroup.Root>
				<ButtonGroup.Text>
					{#snippet child({ props })}
						<Label for="with-text-url" {...props}>https://</Label>
					{/snippet}
				</ButtonGroup.Text>
				<Input id="with-text-url" placeholder="example.com" />
			</ButtonGroup.Root>
		</div>
	{/snippet}
</Story>

<Story name="With input">
	{#snippet template()}
		<div class="flex w-80 flex-col gap-4">
			<ButtonGroup.Root class="w-full">
				<Input type="search" aria-label="Search notes" placeholder="Search notes" />
				<Button variant="outline" aria-label="Search"><SearchIcon /></Button>
			</ButtonGroup.Root>
			<ButtonGroup.Root class="w-full">
				<InputGroup.Root>
					<InputGroup.Input type="email" aria-label="Email to invite" placeholder="Email" />
					<InputGroup.Addon align="inline-end">
						<InputGroup.Text>member</InputGroup.Text>
					</InputGroup.Addon>
				</InputGroup.Root>
				<Button variant="outline">Invite</Button>
			</ButtonGroup.Root>
		</div>
	{/snippet}
</Story>

<Story name="With select">
	{#snippet template()}
		<ButtonGroup.Root aria-label="Amount">
			<NativeSelect.Root aria-label="Currency" class="w-24">
				<NativeSelect.Option value="GBP">GBP</NativeSelect.Option>
				<NativeSelect.Option value="EUR">EUR</NativeSelect.Option>
				<NativeSelect.Option value="USD">USD</NativeSelect.Option>
			</NativeSelect.Root>
			<Input aria-label="Amount" inputmode="decimal" placeholder="0.00" />
			<Button variant="outline">Pay</Button>
		</ButtonGroup.Root>
	{/snippet}
</Story>

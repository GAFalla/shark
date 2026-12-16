<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
	import CheckIcon from '@lucide/svelte/icons/check';
	import ClockIcon from '@lucide/svelte/icons/clock';
	import FileCodeIcon from '@lucide/svelte/icons/file-code';
	import FileTextIcon from '@lucide/svelte/icons/file-text';
	import FileWarningIcon from '@lucide/svelte/icons/file-warning';
	import ImageIcon from '@lucide/svelte/icons/image';
	import RefreshCwIcon from '@lucide/svelte/icons/refresh-cw';
	import TableIcon from '@lucide/svelte/icons/table';
	import XIcon from '@lucide/svelte/icons/x';
	import * as Attachment from '#lib/components/ui/attachment/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';

	const { Story } = defineMeta({
		title: 'UI/Attachment',
		component: Attachment.Root,
		tags: ['autodocs']
	});

	const sizes = ['default', 'sm', 'xs'] as const;

	const files = [
		{ name: 'briefing-notes.pdf', meta: 'PDF, 1.4 MB', icon: FileTextIcon },
		{ name: 'customers.csv', meta: 'CSV, 18 KB', icon: TableIcon },
		{ name: 'renderer.ts', meta: 'TypeScript, 12 KB', icon: FileCodeIcon },
		{ name: 'office-plan.png', meta: 'PNG, 820 KB', icon: ImageIcon }
	];

	const onRemove = fn<(name: string) => void>();
</script>

<Story
	name="States"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const retry = canvas.getByRole('button', { name: 'Retry uploading financial-model.xlsx' });
		// Clickable things show the pointing hand (src/routes/layout.css).
		await expect(getComputedStyle(retry).cursor).toBe('pointer');
		await expect(canvas.getByText('Upload failed. Try again.')).toBeVisible();
		// The state is on the root, for styling, and said in words in the description.
		await expect(canvasElement.querySelectorAll('[data-slot="attachment"]')).toHaveLength(5);
	}}
>
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-2">
			<Attachment.Root state="idle" class="w-full">
				<Attachment.Media><ClockIcon /></Attachment.Media>
				<Attachment.Content>
					<Attachment.Title>selected-file.pdf</Attachment.Title>
					<Attachment.Description>Ready to upload</Attachment.Description>
				</Attachment.Content>
				<Attachment.Actions>
					<Attachment.Action aria-label="Remove selected-file.pdf"><XIcon /></Attachment.Action>
				</Attachment.Actions>
			</Attachment.Root>
			<Attachment.Root state="uploading" class="w-full">
				<Attachment.Media><Spinner aria-label="Uploading" /></Attachment.Media>
				<Attachment.Content>
					<Attachment.Title>design-system.zip</Attachment.Title>
					<Attachment.Description>Uploading, 64%</Attachment.Description>
				</Attachment.Content>
				<Attachment.Actions>
					<Attachment.Action aria-label="Cancel uploading design-system.zip">
						<XIcon />
					</Attachment.Action>
				</Attachment.Actions>
			</Attachment.Root>
			<Attachment.Root state="processing" class="w-full">
				<Attachment.Media><FileTextIcon /></Attachment.Media>
				<Attachment.Content>
					<Attachment.Title>market-research.pdf</Attachment.Title>
					<Attachment.Description>Reading the document</Attachment.Description>
				</Attachment.Content>
				<Attachment.Actions>
					<Attachment.Action aria-label="Remove market-research.pdf"><XIcon /></Attachment.Action>
				</Attachment.Actions>
			</Attachment.Root>
			<Attachment.Root state="error" class="w-full">
				<Attachment.Media><FileWarningIcon /></Attachment.Media>
				<Attachment.Content>
					<Attachment.Title>financial-model.xlsx</Attachment.Title>
					<!-- Say what went wrong in words: the colour alone does not. -->
					<Attachment.Description>Upload failed. Try again.</Attachment.Description>
				</Attachment.Content>
				<Attachment.Actions>
					<Attachment.Action aria-label="Retry uploading financial-model.xlsx">
						<RefreshCwIcon />
					</Attachment.Action>
					<Attachment.Action aria-label="Remove financial-model.xlsx">
						<XIcon />
					</Attachment.Action>
				</Attachment.Actions>
			</Attachment.Root>
			<Attachment.Root state="done" class="w-full">
				<Attachment.Media><CheckIcon /></Attachment.Media>
				<Attachment.Content>
					<Attachment.Title>uploaded-report.pdf</Attachment.Title>
					<Attachment.Description>Uploaded, 1.8 MB</Attachment.Description>
				</Attachment.Content>
				<Attachment.Actions>
					<Attachment.Action aria-label="Remove uploaded-report.pdf"><XIcon /></Attachment.Action>
				</Attachment.Actions>
			</Attachment.Root>
		</div>
	{/snippet}
</Story>

<Story name="Sizes">
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-3">
			{#each sizes as size (size)}
				<Attachment.Root {size} class="w-full">
					<Attachment.Media><FileTextIcon /></Attachment.Media>
					<Attachment.Content>
						<Attachment.Title>quarterly-report.pdf ({size})</Attachment.Title>
						{#if size !== 'xs'}
							<Attachment.Description>PDF, 2.4 MB</Attachment.Description>
						{/if}
					</Attachment.Content>
				</Attachment.Root>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="Vertical">
	{#snippet template()}
		<!-- Pages load nothing from other sites, so the image previews here are token-coloured boxes. -->
		<div class="flex flex-wrap gap-3">
			<Attachment.Root orientation="vertical">
				<Attachment.Media variant="image">
					<div
						role="img"
						aria-label="Preview of office-plan.png"
						class="flex size-full items-center justify-center bg-secondary text-secondary-foreground"
					>
						<ImageIcon />
					</div>
				</Attachment.Media>
				<Attachment.Content>
					<Attachment.Title>office-plan.png</Attachment.Title>
					<Attachment.Description>PNG, 820 KB</Attachment.Description>
				</Attachment.Content>
				<Attachment.Actions>
					<Attachment.Action aria-label="Remove office-plan.png"><XIcon /></Attachment.Action>
				</Attachment.Actions>
			</Attachment.Root>
			<Attachment.Root orientation="vertical" state="uploading">
				<Attachment.Media variant="image">
					<div
						role="img"
						aria-label="Preview of floor-two.png"
						class="flex size-full items-center justify-center bg-secondary text-secondary-foreground"
					>
						<ImageIcon />
					</div>
				</Attachment.Media>
				<Attachment.Content>
					<Attachment.Title>floor-two.png</Attachment.Title>
					<Attachment.Description>Uploading, 30%</Attachment.Description>
				</Attachment.Content>
			</Attachment.Root>
			<Attachment.Root orientation="vertical">
				<Attachment.Media><FileTextIcon /></Attachment.Media>
			</Attachment.Root>
		</div>
	{/snippet}
</Story>

<Story
	name="Group"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole('button', { name: 'Remove customers.csv' }));
		await expect(onRemove).toHaveBeenCalledWith('customers.csv');
	}}
>
	{#snippet template()}
		<!-- A row that scrolls sideways and snaps to each attachment. -->
		<Attachment.Group class="max-w-sm">
			{#each files as file (file.name)}
				<Attachment.Root class="w-64">
					<Attachment.Media><file.icon /></Attachment.Media>
					<Attachment.Content>
						<Attachment.Title>{file.name}</Attachment.Title>
						<Attachment.Description>{file.meta}</Attachment.Description>
					</Attachment.Content>
					<Attachment.Actions>
						<Attachment.Action aria-label="Remove {file.name}" onclick={() => onRemove(file.name)}>
							<XIcon />
						</Attachment.Action>
					</Attachment.Actions>
				</Attachment.Root>
			{/each}
		</Attachment.Group>
	{/snippet}
</Story>

<!-- Makes the whole card open the file. The actions stay separate, so removing a file does not
	open it. -->
<Story
	name="Trigger"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const trigger = canvas.getByRole('button', { name: 'Preview research-summary.pdf' });
		// The trigger covers the whole card, and shows the pointing hand.
		await expect(getComputedStyle(trigger).cursor).toBe('pointer');
		await userEvent.click(trigger);
		const dialog = await screen.findByRole('dialog');
		await waitFor(() => expect(within(dialog).getByText('research-summary.pdf')).toBeVisible());
		await userEvent.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
	}}
>
	{#snippet template()}
		<!-- The trigger fills the card behind the actions, so the actions stay clickable on their own. -->
		<Dialog.Root>
			<Attachment.Root class="w-full max-w-sm">
				<Attachment.Media><FileTextIcon /></Attachment.Media>
				<Attachment.Content>
					<Attachment.Title>research-summary.pdf</Attachment.Title>
					<Attachment.Description>PDF, 3.1 MB</Attachment.Description>
				</Attachment.Content>
				<Attachment.Actions>
					<Attachment.Action aria-label="Remove research-summary.pdf"><XIcon /></Attachment.Action>
				</Attachment.Actions>
				<Dialog.Trigger>
					{#snippet child({ props })}
						<Attachment.Trigger {...props} aria-label="Preview research-summary.pdf" />
					{/snippet}
				</Dialog.Trigger>
			</Attachment.Root>
			<Dialog.Content>
				<Dialog.Header>
					<Dialog.Title>research-summary.pdf</Dialog.Title>
					<Dialog.Description>
						Twelve pages, added by Ada Lovelace on 2 December.
					</Dialog.Description>
				</Dialog.Header>
			</Dialog.Content>
		</Dialog.Root>
	{/snippet}
</Story>

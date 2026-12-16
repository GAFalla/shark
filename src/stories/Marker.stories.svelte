<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, fn, userEvent, within } from 'storybook/test';
	import BookOpenCheckIcon from '@lucide/svelte/icons/book-open-check';
	import FileTextIcon from '@lucide/svelte/icons/file-text';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import SearchIcon from '@lucide/svelte/icons/search';
	import UserPlusIcon from '@lucide/svelte/icons/user-plus';
	import * as Marker from '#lib/components/ui/marker/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';

	const { Story } = defineMeta({
		title: 'UI/Marker',
		component: Marker.Root,
		tags: ['autodocs']
	});

	// Cleared at the start of its play function, so a rerun counts from zero.
	const undo = fn();
</script>

<Story name="Variants">
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-8">
			<Marker.Root>
				<Marker.Content>Grace changed the workspace name to Research.</Marker.Content>
			</Marker.Root>
			<!-- A labelled separator needs no role: its text is read as ordinary content. -->
			<Marker.Root variant="separator">
				<Marker.Content>Today</Marker.Content>
			</Marker.Root>
			<Marker.Root variant="border">
				<Marker.Content>Earlier messages were archived.</Marker.Content>
			</Marker.Root>
		</div>
	{/snippet}
</Story>

<Story name="With icon">
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-8">
			<!-- The icon is hidden from screen readers; the content carries the meaning. -->
			<Marker.Root>
				<Marker.Icon><UserPlusIcon /></Marker.Icon>
				<Marker.Content>Ada joined the conversation</Marker.Content>
			</Marker.Root>
			<Marker.Root variant="separator">
				<Marker.Icon><SearchIcon /></Marker.Icon>
				<Marker.Content>Searched 4 notes</Marker.Content>
			</Marker.Root>
			<Marker.Root class="flex-col">
				<Marker.Icon><BookOpenCheckIcon /></Marker.Icon>
				<Marker.Content>Every note is up to date</Marker.Content>
			</Marker.Root>
		</div>
	{/snippet}
</Story>

<Story name="Bordered rows">
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-3">
			<Marker.Root variant="border">
				<Marker.Icon><SearchIcon /></Marker.Icon>
				<Marker.Content>Searched the workspace for "invoice"</Marker.Content>
			</Marker.Root>
			<Marker.Root variant="border">
				<Marker.Icon><FileTextIcon /></Marker.Icon>
				<Marker.Content>Opened 3 matching notes</Marker.Content>
			</Marker.Root>
			<Marker.Root variant="border">
				<Marker.Icon><BookOpenCheckIcon /></Marker.Icon>
				<Marker.Content>Summarised what they say</Marker.Content>
			</Marker.Root>
		</div>
	{/snippet}
</Story>

<Story
	name="Status"
	play={async ({ canvasElement }) => {
		// Markers for work in progress are live regions, so a screen reader announces them.
		const statuses = within(canvasElement).getAllByRole('status');
		await expect(statuses).toHaveLength(3);
		await expect(statuses[0]).toHaveTextContent('Ada is typing…');
	}}
>
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-8">
			<Marker.Root role="status">
				<Marker.Icon><Spinner /></Marker.Icon>
				<Marker.Content>Ada is typing…</Marker.Content>
			</Marker.Root>
			<Marker.Root variant="separator" role="status">
				<Marker.Icon><Spinner /></Marker.Icon>
				<Marker.Content>Searching your notes</Marker.Content>
			</Marker.Root>
			<!-- shimmer, from shadcn-svelte, animates text that is still streaming. -->
			<Marker.Root role="status">
				<Marker.Content class="shimmer">Thinking…</Marker.Content>
			</Marker.Root>
		</div>
	{/snippet}
</Story>

<Story
	name="Links and buttons"
	play={async ({ canvasElement }) => {
		undo.mockClear();
		const canvas = within(canvasElement);
		const link = canvas.getByRole('link', { name: 'Open the 3 notes it used' });
		await expect(link).toHaveAttribute('href', '#notes');
		await expect(getComputedStyle(link).cursor).toBe('pointer');
		const button = canvas.getByRole('button', { name: 'Undo this change' });
		// Clickable things show the pointing hand, buttons as well as links (src/routes/layout.css).
		await expect(getComputedStyle(button).cursor).toBe('pointer');
		await userEvent.click(button);
		await expect(undo).toHaveBeenCalledOnce();
		await expect(button).toHaveFocus();
		await userEvent.keyboard('{Enter}');
		await expect(undo).toHaveBeenCalledTimes(2);
		await expect(canvas.getByRole('button', { name: 'Undo the change before it' })).toBeDisabled();
	}}
>
	{#snippet template()}
		<div class="flex max-w-sm flex-col gap-8">
			<!-- With onclick the whole marker is a button. The child snippet makes it a link. -->
			<Marker.Root>
				{#snippet child({ props })}
					<a href="#notes" {...props}>
						<Marker.Icon><FileTextIcon /></Marker.Icon>
						<Marker.Content>Open the 3 notes it used</Marker.Content>
					</a>
				{/snippet}
			</Marker.Root>
			<Marker.Root onclick={undo}>
				<Marker.Icon><RotateCcwIcon /></Marker.Icon>
				<Marker.Content>Undo this change</Marker.Content>
			</Marker.Root>
			<Marker.Root onclick={undo} disabled>
				<Marker.Icon><RotateCcwIcon /></Marker.Icon>
				<Marker.Content>Undo the change before it</Marker.Content>
			</Marker.Root>
		</div>
	{/snippet}
</Story>

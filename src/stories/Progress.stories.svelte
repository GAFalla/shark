<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, userEvent, within } from 'storybook/test';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';

	const { Story } = defineMeta({
		title: 'UI/Progress',
		component: Progress,
		tags: ['autodocs'],
		argTypes: {
			value: { control: { type: 'range', min: 0, max: 100, step: 1 } }
		}
	});

	const values = [0, 25, 60, 100];
</script>

<script lang="ts">
	let uploaded = $state(40);
</script>

<Story name="Playground" args={{ value: 60, max: 100 }}>
	{#snippet template(args)}
		<Progress {...args} class="w-72" aria-label="Upload progress" />
	{/snippet}
</Story>

<Story name="Values">
	{#snippet template()}
		<div class="grid w-72 gap-4">
			{#each values as value (value)}
				<Progress {value} aria-label="{value}% done" />
			{/each}
		</div>
	{/snippet}
</Story>

<!-- Say what is progressing, and how far, in words too: the bar alone gives only a rough idea. -->
<Story name="With label">
	{#snippet template()}
		<div class="grid w-full max-w-sm gap-2">
			<div class="flex text-body">
				<span id="progress-upload-label" class="font-medium">Upload progress</span>
				<span class="ms-auto text-muted-foreground tabular-nums">56%</span>
			</div>
			<Progress value={56} aria-labelledby="progress-upload-label" />
		</div>
	{/snippet}
</Story>

<Story
	name="Changing"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const bar = canvas.getByRole('progressbar', { name: 'Files uploaded' });
		await expect(bar).toHaveAttribute('aria-valuenow', '40');
		const button = canvas.getByRole('button', { name: 'Upload another file' });
		await expect(getComputedStyle(button).cursor).toBe('pointer');
		await userEvent.click(button);
		await expect(bar).toHaveAttribute('aria-valuenow', '60');
	}}
>
	{#snippet template()}
		<div class="grid w-72 gap-4">
			<Progress value={uploaded} aria-label="Files uploaded" />
			<Button
				variant="outline"
				onclick={() => {
					uploaded = Math.min(uploaded + 20, 100);
				}}
			>
				Upload another file
			</Button>
		</div>
	{/snippet}
</Story>

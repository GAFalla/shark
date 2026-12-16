<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, waitFor, within } from 'storybook/test';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Collapsible from '#lib/components/ui/collapsible/index.js';

	const { Story } = defineMeta({
		title: 'UI/Collapsible',
		component: Collapsible.Root,
		tags: ['autodocs']
	});
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const trigger = canvas.getByRole('button', { name: 'Show details' });
		await expect(trigger).toHaveAttribute('aria-expanded', 'false');
		await expect(canvas.queryByText('Created by Ada Lovelace')).not.toBeVisible();
		await userEvent.click(trigger);
		await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		await waitFor(() => expect(canvas.getByText('Created by Ada Lovelace')).toBeVisible());
	}}
>
	{#snippet template()}
		<Collapsible.Root class="flex max-w-sm flex-col gap-2">
			<div class="flex items-center justify-between gap-4">
				<span class="text-body font-medium">Quarterly plan</span>
				<Collapsible.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="ghost" size="sm" class="group">
							Show details
							<ChevronDownIcon class="group-aria-expanded:rotate-180" aria-hidden="true" />
						</Button>
					{/snippet}
				</Collapsible.Trigger>
			</div>
			<Collapsible.Content class="flex flex-col gap-1 rounded-md border border-border p-3">
				<p class="text-body">Created by Ada Lovelace</p>
				<p class="text-caption text-muted-foreground">Last changed on 2 December</p>
			</Collapsible.Content>
		</Collapsible.Root>
	{/snippet}
</Story>

<Story name="Open">
	{#snippet template()}
		<Collapsible.Root open class="flex max-w-sm flex-col gap-2">
			<Collapsible.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="outline" class="w-fit">Hide the archive</Button>
				{/snippet}
			</Collapsible.Trigger>
			<Collapsible.Content class="rounded-md border border-border p-3 text-body">
				Twelve notes from last year.
			</Collapsible.Content>
		</Collapsible.Root>
	{/snippet}
</Story>

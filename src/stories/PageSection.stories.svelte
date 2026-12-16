<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import PageSection from '#lib/components/page/page-section.svelte';
	import { Button } from '#lib/components/ui/button/index.js';

	const { Story } = defineMeta({
		title: 'Page/Page section',
		component: PageSection,
		tags: ['autodocs']
	});
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByRole('region', { name: 'Invitations' })).toBeVisible();
	}}
>
	{#snippet template()}
		<PageSection title="Invitations"><p class="text-body">The section's content.</p></PageSection>
	{/snippet}
</Story>

<Story name="With an explanation and an action">
	{#snippet template()}
		<PageSection title="Tasks" description="What is left to do.">
			{#snippet actions()}<Button variant="outline" size="sm">Add task</Button>{/snippet}
			<p class="text-body">The section's content.</p>
		</PageSection>
	{/snippet}
</Story>

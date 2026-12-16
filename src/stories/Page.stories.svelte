<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import Page from '#lib/components/page/page.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';

	const { Story } = defineMeta({
		title: 'Page/Page',
		component: Page,
		tags: ['autodocs'],
		parameters: { layout: 'fullscreen' }
	});
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByRole('heading', { level: 1 })).toHaveTextContent(
			'Notes'
		);
		await expect(document.title).toBe('Notes · shark');
	}}
>
	{#snippet template()}
		<Page title="Notes" description="Notes everyone in Acme can read.">
			<p class="text-body">The page's content.</p>
		</Page>
	{/snippet}
</Story>

<Story name="About one thing">
	{#snippet template()}
		<Page
			title="Move the library catalogue"
			description="Started by Grace Hopper."
			back={{ label: 'Projects', href: '#projects' }}
		>
			{#snippet status()}<Badge variant="secondary">In progress</Badge>{/snippet}
			{#snippet actions()}
				<Button>Finish</Button>
				<Button variant="outline">Edit</Button>
			{/snippet}
		</Page>
	{/snippet}
</Story>

<!-- A name someone typed can be any length, with nowhere to break it. -->
<Story
	name="A long name"
	play={async ({ canvasElement }) => {
		await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(canvasElement.clientWidth);
	}}
>
	{#snippet template()}
		<div class="max-w-sm">
			<Page title={'Catalogue'.repeat(12)} back={{ label: 'Projects', href: '#projects' }}>
				{#snippet actions()}<Button variant="outline">Edit</Button>{/snippet}
			</Page>
		</div>
	{/snippet}
</Story>

<!-- Only for a table of five columns or more: longer lines of text are hard to read. -->
<Story name="Wide">
	{#snippet template()}
		<Page title="Users" description="Everyone with an account, in every workspace." width="wide" />
	{/snippet}
</Story>

<Story name="With a line above the title">
	{#snippet template()}
		<Page
			title="Page not found"
			description="Check the address, or go back to the home page."
			eyebrow="Error 404"
		/>
	{/snippet}
</Story>

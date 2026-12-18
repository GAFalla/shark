<script module lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, waitFor, within } from 'storybook/test';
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
		await expect(document.title).toBe(m.page_title({ page: 'Notes' }));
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

<!-- Not the newest page of a list: the tab's title says so, and a screen reader reads it out as the
	page changes. -->
<Story
	name="An older page of a list"
	play={async () => {
		await waitFor(() => expect(document.title).toBe(m.page_title_older({ page: 'Notes' })));
	}}
>
	{#snippet template()}
		<Page title="Notes" older />
	{/snippet}
</Story>

<!-- A list searched for something: the tab's title says what. -->
<Story
	name="A search"
	play={async () => {
		await waitFor(() =>
			expect(document.title).toBe(m.page_title_search({ page: 'Users', search: 'ann' }))
		);
	}}
>
	{#snippet template()}
		<Page title="Users" search="ann" width="wide" />
	{/snippet}
</Story>

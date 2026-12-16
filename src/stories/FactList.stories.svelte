<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import Fact from '#lib/components/page/fact.svelte';
	import FactList from '#lib/components/page/fact-list.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';

	const { Story } = defineMeta({
		title: 'Page/Fact list',
		component: FactList,
		tags: ['autodocs']
	});
</script>

{#snippet facts()}
	<FactList>
		<Fact label="Owner">Grace Hopper</Fact>
		<Fact label="State"><Badge variant="secondary">In progress</Badge></Fact>
		<Fact label="Address">https://example.com/{'catalogue/'.repeat(12)}</Fact>
	</FactList>
{/snippet}

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getAllByRole('term')).toHaveLength(3);
		await expect(canvas.getAllByRole('definition')[0]).toHaveTextContent('Grace Hopper');
	}}
>
	{#snippet template()}<div class="@container max-w-2xl">{@render facts()}</div>{/snippet}
</Story>

<!-- Where there is no room beside the name, as on a phone, the value goes under it. -->
<Story name="Narrow">
	{#snippet template()}<div class="@container max-w-xs">{@render facts()}</div>{/snippet}
</Story>

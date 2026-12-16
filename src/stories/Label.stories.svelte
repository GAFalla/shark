<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';

	const { Story } = defineMeta({
		title: 'UI/Label',
		component: Label,
		tags: ['autodocs']
	});
</script>

<Story name="Default">
	{#snippet template()}
		<div class="grid w-72 gap-field">
			<Label for="name">Full name</Label>
			<Input id="name" />
		</div>
	{/snippet}
</Story>

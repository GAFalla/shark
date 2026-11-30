<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as Avatar from '#lib/components/ui/avatar/index.js';

	const { Story } = defineMeta({
		title: 'UI/Avatar',
		component: Avatar.Root,
		tags: ['autodocs']
	});
</script>

<Story name="Initials">
	{#snippet template()}
		<Avatar.Root>
			<Avatar.Fallback>AT</Avatar.Fallback>
		</Avatar.Root>
	{/snippet}
</Story>

<Story name="Group">
	{#snippet template()}
		<Avatar.Group>
			<Avatar.Root><Avatar.Fallback>AT</Avatar.Fallback></Avatar.Root>
			<Avatar.Root><Avatar.Fallback>GH</Avatar.Fallback></Avatar.Root>
			<Avatar.GroupCount>+3</Avatar.GroupCount>
		</Avatar.Group>
	{/snippet}
</Story>

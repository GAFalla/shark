<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import HistoryIcon from '@lucide/svelte/icons/history';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';

	const { Story } = defineMeta({
		title: 'UI/Empty',
		component: Empty.Root,
		tags: ['autodocs']
	});
</script>

<Story name="With icon">
	{#snippet template()}
		<Empty.Root>
			<Empty.Header>
				<Empty.Media variant="icon"><HistoryIcon /></Empty.Media>
				<Empty.Title>No activity yet</Empty.Title>
				<Empty.Description>Invitations and changes of role show here.</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{/snippet}
</Story>

<Story name="With content">
	{#snippet template()}
		<Empty.Root class="border border-dashed">
			<Empty.Header>
				<Empty.Media><HistoryIcon /></Empty.Media>
				<Empty.Title>No projects</Empty.Title>
				<Empty.Description>Create one to get started.</Empty.Description>
			</Empty.Header>
			<Empty.Content><Button>New project</Button></Empty.Content>
		</Empty.Root>
	{/snippet}
</Story>

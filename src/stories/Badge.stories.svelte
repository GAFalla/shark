<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Badge } from '#lib/components/ui/badge/index.js';

	const { Story } = defineMeta({
		title: 'UI/Badge',
		component: Badge,
		tags: ['autodocs']
	});
</script>

<Story name="Variants">
	{#snippet template()}
		<div class="flex flex-wrap gap-2">
			<Badge>Owner</Badge>
			<Badge variant="secondary">Admin</Badge>
			<Badge variant="outline">Member</Badge>
			<Badge variant="destructive">Not delivered</Badge>
			<Badge variant="ghost">Draft</Badge>
			<Badge variant="link" href="#badge">Link</Badge>
		</div>
	{/snippet}
</Story>

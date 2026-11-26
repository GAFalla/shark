<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';

	const { Story } = defineMeta({
		title: 'UI/Card',
		component: Card.Root,
		tags: ['autodocs']
	});
</script>

<Story name="Default">
	{#snippet template()}
		<Card.Root class="w-80">
			<Card.Header>
				<Card.Title>Project settings</Card.Title>
				<Card.Description>Manage how this project is shared.</Card.Description>
			</Card.Header>
			<Card.Content>
				<p class="text-body">Anyone with the link can view this project.</p>
			</Card.Content>
			<Card.Footer class="gap-2">
				<Button>Save</Button>
				<Button variant="outline">Cancel</Button>
			</Card.Footer>
		</Card.Root>
	{/snippet}
</Story>

<Story name="With action">
	{#snippet template()}
		<Card.Root class="w-80">
			<Card.Header>
				<Card.Title>Team members</Card.Title>
				<Card.Description>Three people have access.</Card.Description>
				<Card.Action>
					<Button variant="outline" size="sm">Invite</Button>
				</Card.Action>
			</Card.Header>
			<Card.Content>
				<p class="text-body text-muted-foreground">Invitations expire after seven days.</p>
			</Card.Content>
		</Card.Root>
	{/snippet}
</Story>

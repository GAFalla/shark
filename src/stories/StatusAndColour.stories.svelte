<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { expect, within } from 'storybook/test';
	import { Badge } from '#lib/components/ui/badge/index.js';

	/**
	 * What each Badge colour means, so the same colour says the same thing on every page. The guide
	 * on this page has the rules.
	 */
	const { Story } = defineMeta({ title: 'Patterns/Status and colour' });
</script>

<!-- Roles, strongest first: a filled badge for the one that can do most, grey for one worth
	noticing, outlined for the usual one. -->
<Story
	name="Roles"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		for (const role of ['Owner', 'Admin', 'Member']) {
			await expect(canvas.getByText(role)).toBeVisible();
		}
	}}
>
	{#snippet template()}
		<div class="flex gap-2">
			<Badge>Owner</Badge>
			<Badge variant="secondary">Admin</Badge>
			<Badge variant="outline">Member</Badge>
		</div>
	{/snippet}
</Story>

<!-- States, as short adjectives: grey for one on its way, outlined for one not done yet, red only
	for something gone wrong that someone must act on. -->
<Story
	name="States"
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText('Not delivered')).toBeVisible();
	}}
>
	{#snippet template()}
		<div class="flex gap-2">
			<Badge variant="secondary">Waiting</Badge>
			<Badge variant="outline">Unverified</Badge>
			<Badge variant="destructive">Not delivered</Badge>
		</div>
	{/snippet}
</Story>

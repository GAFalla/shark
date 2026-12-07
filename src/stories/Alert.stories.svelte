<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import InfoIcon from '@lucide/svelte/icons/info';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';

	const { Story } = defineMeta({
		title: 'UI/Alert',
		component: Alert.Root,
		tags: ['autodocs']
	});
</script>

<Story name="Default">
	{#snippet template()}
		<Alert.Root role="status" class="max-w-md">
			<InfoIcon />
			<Alert.Title>Email address changed</Alert.Title>
			<Alert.Description>You sign in with your new address from now on.</Alert.Description>
		</Alert.Root>
	{/snippet}
</Story>

<Story name="Destructive">
	{#snippet template()}
		<Alert.Root variant="destructive" class="max-w-md">
			<TriangleAlertIcon />
			<Alert.Title>Cannot delete your account yet</Alert.Title>
			<Alert.Description>First make someone else an owner of Acme.</Alert.Description>
		</Alert.Root>
	{/snippet}
</Story>

<Story name="With action">
	{#snippet template()}
		<Alert.Root role="status" class="max-w-md">
			<InfoIcon />
			<Alert.Title>A new version is available</Alert.Title>
			<Alert.Description>Reload to use it.</Alert.Description>
			<Alert.Action><Button size="sm" variant="outline">Reload</Button></Alert.Action>
		</Alert.Root>
	{/snippet}
</Story>

<Story name="Description only">
	{#snippet template()}
		<Alert.Root role="status" class="max-w-md">
			<InfoIcon />
			<Alert.Description>That link has expired. Ask for a new one below.</Alert.Description>
		</Alert.Root>
	{/snippet}
</Story>

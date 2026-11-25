<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, screen, userEvent, within } from 'storybook/test';
	import * as Select from '#lib/components/ui/select/index.js';

	const roles = [
		{ value: 'viewer', label: 'Viewer' },
		{ value: 'editor', label: 'Editor' },
		{ value: 'admin', label: 'Admin' }
	];

	const { Story } = defineMeta({
		title: 'UI/Select',
		component: Select.Root,
		tags: ['autodocs']
	});
</script>

<script lang="ts">
	let value = $state('');
	const selected = $derived(roles.find((role) => role.value === value)?.label ?? 'Choose a role');
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole('combobox', { name: 'Role' }));
		await userEvent.click(await screen.findByRole('option', { name: 'Editor' }));
		await expect(within(canvasElement).getByRole('combobox', { name: 'Role' })).toHaveTextContent(
			'Editor'
		);
	}}
>
	{#snippet template()}
		<Select.Root type="single" bind:value>
			<Select.Trigger class="w-48" aria-label="Role">{selected}</Select.Trigger>
			<Select.Content>
				<Select.Group>
					<Select.Label>Roles</Select.Label>
					{#each roles as role (role.value)}
						<Select.Item value={role.value} label={role.label}>{role.label}</Select.Item>
					{/each}
				</Select.Group>
			</Select.Content>
		</Select.Root>
	{/snippet}
</Story>

<Story name="Disabled">
	{#snippet template()}
		<Select.Root type="single" disabled>
			<Select.Trigger class="w-48" aria-label="Role">Choose a role</Select.Trigger>
			<Select.Content>
				<Select.Item value="viewer" label="Viewer">Viewer</Select.Item>
			</Select.Content>
		</Select.Root>
	{/snippet}
</Story>

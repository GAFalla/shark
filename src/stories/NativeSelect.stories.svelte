<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, within } from 'storybook/test';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import * as NativeSelect from '#lib/components/ui/native-select/index.js';

	const sizes = ['sm', 'default'] as const;
	const roles = [
		{ value: 'member', label: 'Member' },
		{ value: 'admin', label: 'Admin' },
		{ value: 'owner', label: 'Owner' }
	];

	const { Story } = defineMeta({
		title: 'UI/Native select',
		component: NativeSelect.Root,
		tags: ['autodocs'],
		argTypes: {
			size: { control: { type: 'select' }, options: sizes },
			disabled: { control: 'boolean' }
		}
	});
</script>

<Story
	name="Playground"
	args={{ size: 'default' }}
	play={async ({ canvasElement }) => {
		const select = within(canvasElement).getByLabelText('Role');
		await expect(select).toHaveValue('member');
		await userEvent.selectOptions(select, 'admin');
		await expect(select).toHaveValue('admin');
		// Clickable things show the pointing hand (src/routes/layout.css).
		await expect(getComputedStyle(select).cursor).toBe('pointer');
	}}
>
	{#snippet template(args)}
		<div class="grid w-48 gap-field">
			<Label for="playground">Role</Label>
			<NativeSelect.Root id="playground" class="w-full" {...args}>
				{#each roles as role (role.value)}
					<NativeSelect.Option value={role.value}>{role.label}</NativeSelect.Option>
				{/each}
			</NativeSelect.Root>
		</div>
	{/snippet}
</Story>

<Story name="Sizes">
	{#snippet template()}
		<div class="flex flex-wrap items-end gap-3">
			{#each sizes as size (size)}
				<NativeSelect.Root {size} aria-label="Role, size {size}">
					{#each roles as role (role.value)}
						<NativeSelect.Option value={role.value}>{role.label}</NativeSelect.Option>
					{/each}
				</NativeSelect.Root>
			{/each}
		</div>
	{/snippet}
</Story>

<Story name="Placeholder">
	{#snippet template()}
		<div class="grid w-48 gap-field">
			<Label for="placeholder">Role</Label>
			<NativeSelect.Root id="placeholder" value="" class="w-full">
				<NativeSelect.Option value="" disabled>Choose a role</NativeSelect.Option>
				{#each roles as role (role.value)}
					<NativeSelect.Option value={role.value}>{role.label}</NativeSelect.Option>
				{/each}
			</NativeSelect.Root>
		</div>
	{/snippet}
</Story>

<Story name="Groups">
	{#snippet template()}
		<div class="grid w-56 gap-field">
			<Label for="groups">Time zone</Label>
			<NativeSelect.Root id="groups" value="Europe/London" class="w-full">
				<NativeSelect.OptGroup label="Europe">
					<NativeSelect.Option value="Europe/London">London</NativeSelect.Option>
					<NativeSelect.Option value="Europe/Paris">Paris</NativeSelect.Option>
					<NativeSelect.Option value="Europe/Berlin">Berlin</NativeSelect.Option>
				</NativeSelect.OptGroup>
				<NativeSelect.OptGroup label="Americas">
					<NativeSelect.Option value="America/New_York">New York</NativeSelect.Option>
					<NativeSelect.Option value="America/Chicago">Chicago</NativeSelect.Option>
					<NativeSelect.Option value="America/Los_Angeles">Los Angeles</NativeSelect.Option>
				</NativeSelect.OptGroup>
			</NativeSelect.Root>
		</div>
	{/snippet}
</Story>

<Story name="Disabled">
	{#snippet template()}
		<div class="grid gap-4">
			<div class="grid w-48 gap-field">
				<Label for="disabled">Role</Label>
				<NativeSelect.Root id="disabled" disabled class="w-full">
					{#each roles as role (role.value)}
						<NativeSelect.Option value={role.value}>{role.label}</NativeSelect.Option>
					{/each}
				</NativeSelect.Root>
			</div>
			<div class="grid w-48 gap-field">
				<Label for="disabled-option">Role, owner unavailable</Label>
				<NativeSelect.Root id="disabled-option" class="w-full">
					{#each roles as role (role.value)}
						<NativeSelect.Option value={role.value} disabled={role.value === 'owner'}>
							{role.label}
						</NativeSelect.Option>
					{/each}
				</NativeSelect.Root>
			</div>
		</div>
	{/snippet}
</Story>

<Story name="Invalid">
	{#snippet template()}
		<Field.Field data-invalid={true} class="w-56">
			<Field.Label for="invalid">Role</Field.Label>
			<NativeSelect.Root
				id="invalid"
				value=""
				aria-invalid="true"
				aria-describedby="invalid-error"
				class="w-full"
			>
				<NativeSelect.Option value="" disabled>Choose a role</NativeSelect.Option>
				{#each roles as role (role.value)}
					<NativeSelect.Option value={role.value}>{role.label}</NativeSelect.Option>
				{/each}
			</NativeSelect.Root>
			<Field.Error id="invalid-error">Choose a role.</Field.Error>
		</Field.Field>
	{/snippet}
</Story>

<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, within } from 'storybook/test';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';

	const roles = [
		{ value: 'member', label: 'Member', hint: 'Reads and writes notes.' },
		{ value: 'admin', label: 'Admin', hint: 'Also manages members and invitations.' },
		{ value: 'owner', label: 'Owner', hint: 'Also renames and deletes the workspace.' }
	];

	const { Story } = defineMeta({
		title: 'UI/Radio group',
		component: RadioGroup.Root,
		tags: ['autodocs']
	});
</script>

<Story
	name="Default"
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const member = canvas.getByRole('radio', { name: 'Member' });
		const admin = canvas.getByRole('radio', { name: 'Admin' });
		await expect(member).toBeChecked();
		await userEvent.click(admin);
		await expect(admin).toBeChecked();
		await expect(member).not.toBeChecked();
		// Clickable things show the pointing hand (src/routes/layout.css).
		await expect(getComputedStyle(member).cursor).toBe('pointer');
	}}
>
	{#snippet template()}
		<RadioGroup.Root value="member" aria-label="Role" class="w-48">
			{#each roles as role (role.value)}
				<div class="flex items-center gap-2">
					<RadioGroup.Item value={role.value} id="default-{role.value}" />
					<Label for="default-{role.value}">{role.label}</Label>
				</div>
			{/each}
		</RadioGroup.Root>
	{/snippet}
</Story>

<Story name="With descriptions">
	{#snippet template()}
		<Field.Set class="w-80">
			<Field.Legend id="described-legend">Role</Field.Legend>
			<RadioGroup.Root value="admin" aria-labelledby="described-legend">
				{#each roles as role (role.value)}
					<Field.Field orientation="horizontal">
						<RadioGroup.Item
							value={role.value}
							id="described-{role.value}"
							aria-describedby="described-{role.value}-hint"
						/>
						<Field.Content>
							<Field.Label for="described-{role.value}">{role.label}</Field.Label>
							<Field.Description id="described-{role.value}-hint">{role.hint}</Field.Description>
						</Field.Content>
					</Field.Field>
				{/each}
			</RadioGroup.Root>
		</Field.Set>
	{/snippet}
</Story>

<Story name="Horizontal">
	{#snippet template()}
		<RadioGroup.Root value="member" orientation="horizontal" aria-label="Role" class="flex gap-4">
			{#each roles as role (role.value)}
				<div class="flex items-center gap-2">
					<RadioGroup.Item value={role.value} id="horizontal-{role.value}" />
					<Label for="horizontal-{role.value}">{role.label}</Label>
				</div>
			{/each}
		</RadioGroup.Root>
	{/snippet}
</Story>

<Story name="Disabled">
	{#snippet template()}
		<div class="grid gap-6">
			<RadioGroup.Root value="member" disabled aria-label="Role, locked" class="w-48">
				{#each roles as role (role.value)}
					<div class="flex items-center gap-2">
						<RadioGroup.Item value={role.value} id="disabled-{role.value}" />
						<Label for="disabled-{role.value}">{role.label}</Label>
					</div>
				{/each}
			</RadioGroup.Root>
			<RadioGroup.Root value="member" aria-label="Role, owner unavailable" class="w-48">
				{#each roles as role (role.value)}
					<div class="flex items-center gap-2">
						<RadioGroup.Item
							value={role.value}
							id="one-disabled-{role.value}"
							disabled={role.value === 'owner'}
						/>
						<Label for="one-disabled-{role.value}">{role.label}</Label>
					</div>
				{/each}
			</RadioGroup.Root>
		</div>
	{/snippet}
</Story>

<Story name="Invalid">
	{#snippet template()}
		<Field.Set data-invalid={true} class="w-72">
			<Field.Legend id="invalid-legend">Role</Field.Legend>
			<RadioGroup.Root
				aria-labelledby="invalid-legend"
				aria-describedby="invalid-error"
				aria-invalid="true"
			>
				{#each roles as role (role.value)}
					<div class="flex items-center gap-2">
						<RadioGroup.Item value={role.value} id="invalid-{role.value}" aria-invalid="true" />
						<Label for="invalid-{role.value}">{role.label}</Label>
					</div>
				{/each}
			</RadioGroup.Root>
			<Field.Error id="invalid-error">Choose a role.</Field.Error>
		</Field.Set>
	{/snippet}
</Story>

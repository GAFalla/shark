<script lang="ts">
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import { m } from '#lib/paraglide/messages.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { roleName, workspaceRoles, type WorkspaceRole } from '#lib/roles.ts';

	let {
		name,
		role,
		otherRoles,
		canRemove,
		onlyOwner = false,
		onChangeRole,
		onRemove
	}: {
		/** The member's name, for the menu's label. */
		name: string;
		role: WorkspaceRole;
		/** The roles the signed-in user may give them instead. */
		otherRoles: WorkspaceRole[];
		canRemove: boolean;
		/** Their own role, as the only owner: shown switched off, with what would make it possible. */
		onlyOwner?: boolean;
		onChangeRole: (role: WorkspaceRole) => unknown;
		onRemove: () => unknown;
	} = $props();

	const uid = $props.id();
	let open = $state(false);

	/** Their role and the ones they may be given, strongest first. */
	const choices = $derived(
		workspaceRoles.filter((each) => each === role || otherRoles.includes(each))
	);

	function choose(value: string) {
		// Close first: the new role shows behind the menu while the server saves it.
		open = false;
		const chosen = workspaceRoles.find((each) => each === value);
		if (chosen && chosen !== role) void onChangeRole(chosen);
	}
</script>

<DropdownMenu.Root bind:open>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label={m.members_actions_label({ name })}
				{...props}
			>
				<EllipsisIcon />
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end">
		{#if onlyOwner}
			<DropdownMenu.Group>
				<DropdownMenu.GroupHeading>{m.members_role_heading()}</DropdownMenu.GroupHeading>
				<DropdownMenu.RadioGroup value={role}>
					{#each workspaceRoles as each (each)}
						<DropdownMenu.RadioItem value={each} disabled aria-describedby="{uid}-blocked">
							{roleName(each)}
						</DropdownMenu.RadioItem>
					{/each}
				</DropdownMenu.RadioGroup>
				<p id="{uid}-blocked" class="max-w-56 px-2 pb-1 text-caption text-muted-foreground">
					{m.members_own_role_blocked_only_owner()}
				</p>
			</DropdownMenu.Group>
		{:else if otherRoles.length}
			<DropdownMenu.Group>
				<DropdownMenu.GroupHeading>{m.members_role_heading()}</DropdownMenu.GroupHeading>
				<DropdownMenu.RadioGroup value={role} onValueChange={choose}>
					{#each choices as each (each)}
						<DropdownMenu.RadioItem value={each}>{roleName(each)}</DropdownMenu.RadioItem>
					{/each}
				</DropdownMenu.RadioGroup>
			</DropdownMenu.Group>
		{/if}
		{#if otherRoles.length && canRemove}
			<DropdownMenu.Separator />
		{/if}
		{#if canRemove}
			<DropdownMenu.Item variant="destructive" onSelect={onRemove}>
				{m.members_remove()}
			</DropdownMenu.Item>
		{/if}
	</DropdownMenu.Content>
</DropdownMenu.Root>

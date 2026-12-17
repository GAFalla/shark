<script lang="ts">
	import { keepFocus } from '#lib/keep-focus.ts';
	import { toast } from 'svelte-sonner';
	import { refreshAll } from '$app/navigation';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import ConfirmDialog from '#lib/components/forms/confirm-dialog.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { roleName, type WorkspaceRole } from '#lib/roles.ts';
	import MemberActions from './member-actions.svelte';
	import { changeMemberRole, getMembers, removeMember } from './members.remote.ts';

	type Member = Awaited<ReturnType<typeof getMembers>>['members'][number];

	let {
		members,
		workspace
	}: {
		members: Member[];
		/** The workspace's name, for the confirmation. */
		workspace: string;
	} = $props();

	const badge = { owner: 'default', admin: 'secondary', member: 'outline' } as const;

	/** The member being removed, while the confirmation is open or closing. */
	let removing = $state<Member>();
	let confirming = $state(false);

	/** The signed-in person's new role, while they are asked about it. */
	let ownRole = $state<{ member: Member; next: WorkspaceRole }>();
	let givingUpRole = $state(false);

	async function saveRole(member: Member, role: WorkspaceRole) {
		const { id, you } = member;
		// The new role shows at once, and goes back if the server refuses.
		await changeMemberRole({ memberId: id, role }).updates(
			getMembers().withOverride((current) => ({
				...current,
				members: current.members.map((each) => (each.id === id ? { ...each, role } : each))
			}))
		);
		// Changing your own role changes what you may do everywhere on the page.
		if (you) await refreshAll();
	}

	async function changeRole(member: Member, role: WorkspaceRole) {
		// They cannot give themselves the old role back, so they are asked first. Anyone else's
		// can be changed back from the same menu.
		if (member.you) {
			ownRole = { member, next: role };
			givingUpRole = true;
			return;
		}
		try {
			await saveRole(member, role);
			toast.success(m.members_role_changed({ name: member.name, role: roleName(role) }));
		} catch (caught) {
			toastFailure(m.members_role_change_failed(), caught);
		}
	}

	function confirmRemoval(member: Member) {
		removing = member;
		confirming = true;
	}
</script>

<Table.Root>
	<Table.Header>
		<Table.Row>
			<Table.Head>{m.members_column_name()}</Table.Head>
			<Table.Head>{m.members_column_role()}</Table.Head>
			<Table.Head><span class="sr-only">{m.members_column_actions()}</span></Table.Head>
		</Table.Row>
	</Table.Header>
	<Table.Body {@attach keepFocus()}>
		{#each members as member (member.id)}
			<Table.Row>
				<!-- The address sits under the name, so the table fits a phone without scrolling. -->
				<Table.Cell class="whitespace-normal">
					<span class="grid">
						<span class="font-medium">
							{member.you ? m.members_you({ name: member.name }) : member.name}
						</span>
						<span class="text-caption wrap-anywhere text-muted-foreground">{member.email}</span>
					</span>
				</Table.Cell>
				<Table.Cell><Badge variant={badge[member.role]}>{roleName(member.role)}</Badge></Table.Cell>
				<Table.Cell class="text-right">
					{#if member.otherRoles.length || member.canRemove}
						<MemberActions
							name={member.name}
							role={member.role}
							otherRoles={member.otherRoles}
							canRemove={member.canRemove}
							onChangeRole={(role: WorkspaceRole) => changeRole(member, role)}
							onRemove={() => confirmRemoval(member)}
						/>
					{/if}
				</Table.Cell>
			</Table.Row>
		{/each}
	</Table.Body>
</Table.Root>

<!-- The member is a parameter, so each dialog keeps showing them while it closes, even if it is
	opened for someone else. -->
{#if removing}
	{@render removal(removing)}
{/if}

{#if ownRole}
	{@render givingUp(ownRole.member, ownRole.next)}
{/if}

{#snippet removal(member: Member)}
	{const remove = $derived(removeMember.for(member.id))}
	<ConfirmDialog
		bind:open={confirming}
		form={remove}
		title={m.members_remove_title({ name: member.name })}
		description={m.members_remove_description({ workspace })}
		confirm={m.members_remove()}
		succeeded={m.members_removed({ name: member.name })}
		failed={m.members_remove_failed()}
		updates={() => {
			// They disappear at once, and come back if the server refuses. Read once: the override
			// runs again later, and the dialog may show someone else by then.
			const { id } = member;
			return [
				getMembers().withOverride((current) => ({
					...current,
					members: current.members.filter((each) => each.id !== id)
				}))
			];
		}}
	>
		<Input {...remove.fields.memberId.as('hidden', member.id)} />
	</ConfirmDialog>
{/snippet}

{#snippet givingUp(member: Member, next: WorkspaceRole)}
	<ConfirmDialog
		bind:open={givingUpRole}
		title={m.members_own_role_title({ role: roleName(member.role) })}
		description={m.members_own_role_description({ next: roleName(next) })}
		confirm={m.members_own_role_confirm()}
		succeeded={m.members_role_changed({ name: member.name, role: roleName(next) })}
		failed={m.members_role_change_failed()}
		action={() => saveRole(member, next)}
	/>
{/snippet}

<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { refreshAll } from '$app/navigation';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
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

	async function changeRole(member: Member, role: WorkspaceRole) {
		try {
			// The new role shows at once, and goes back if the server refuses.
			await changeMemberRole({ memberId: member.id, role }).updates(
				getMembers().withOverride((current) => ({
					...current,
					members: current.members.map((each) => (each.id === member.id ? { ...each, role } : each))
				}))
			);
			// Changing your own role changes what you may do everywhere on the page.
			if (member.you) await refreshAll();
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
	<Table.Body>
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

<AlertDialog.Root bind:open={confirming}>
	<AlertDialog.Content>
		{#if removing}
			{@render confirmation(removing)}
		{/if}
	</AlertDialog.Content>
</AlertDialog.Root>

<!-- The member is a parameter, so the dialog follows `removing` if it changes while the
	dialog is still closing. -->
{#snippet confirmation(member: Member)}
	{const remove = $derived(removeMember.for(member.id))}
	<AlertDialog.Header>
		<AlertDialog.Title>{m.members_remove_title({ name: member.name })}</AlertDialog.Title>
		<AlertDialog.Description>
			{m.members_remove_description({ workspace })}
		</AlertDialog.Description>
	</AlertDialog.Header>
	<form
		{...remove.enhance(async (form) => {
			// Read once: the override runs again later, and the dialog may show someone else by then.
			const { id, name } = member;
			confirming = false;
			try {
				// They disappear at once, and come back if the server refuses.
				await form.submit().updates(
					getMembers().withOverride((current) => ({
						...current,
						members: current.members.filter((each) => each.id !== id)
					}))
				);
				toast.success(m.members_removed({ name }));
			} catch (caught) {
				toastFailure(m.members_remove_failed(), caught);
			}
		})}
	>
		<Input {...remove.fields.memberId.as('hidden', member.id)} />
		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.members_cancel()}</AlertDialog.Cancel>
			<Button type="submit" variant="destructive">{m.members_remove()}</Button>
		</AlertDialog.Footer>
	</form>
{/snippet}

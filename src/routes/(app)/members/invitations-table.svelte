<script lang="ts">
	import { keepFocus } from '#lib/keep-focus.ts';
	import ConfirmDialog from '#lib/components/forms/confirm-dialog.svelte';
	import PageSection from '#lib/components/page/page-section.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { formatDate } from '#lib/format.ts';
	import { roleName } from '#lib/roles.ts';
	import { cancelInvitation, getMembers } from './members.remote.ts';

	type Invitation = Awaited<ReturnType<typeof getMembers>>['invitations'][number];

	let { invitations }: { invitations: Invitation[] } = $props();

	/** The invitation being cancelled, while the question is open or closing. */
	let canceling = $state<Invitation>();
	let confirming = $state(false);
</script>

<PageSection title={m.invitations_pending_heading()}>
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{m.members_column_email()}</Table.Head>
				<Table.Head class="hidden @md:table-cell">{m.invitations_column_status()}</Table.Head>
				<Table.Head><span class="sr-only">{m.members_column_actions()}</span></Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body {@attach keepFocus()}>
			{#each invitations as invitation (invitation.id)}
				<Table.Row>
					<!-- The role sits under the address, and on a narrow screen the status too, so the
						address has the room to stay whole and the table fits a phone without scrolling. -->
					<Table.Cell class="whitespace-normal">
						<span class="grid justify-items-start gap-1">
							<span class="grid">
								<span class="font-medium wrap-anywhere">{invitation.email}</span>
								<span class="text-caption text-muted-foreground">{roleName(invitation.role)}</span>
							</span>
							<span class="grid justify-items-start gap-1 @md:hidden">
								{@render status(invitation)}
							</span>
						</span>
					</Table.Cell>
					<Table.Cell class="hidden @md:table-cell">
						<span class="grid justify-items-start gap-1">{@render status(invitation)}</span>
					</Table.Cell>
					<Table.Cell class="text-right">
						{#if invitation.canCancel}
							<Button
								variant="outline"
								size="sm"
								aria-label={m.invitations_cancel_label({ email: invitation.email })}
								onclick={() => {
									canceling = invitation;
									confirming = true;
								}}
							>
								{m.invitations_cancel()}
							</Button>
						{/if}
					</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>
</PageSection>

{#snippet status(invitation: Invitation)}
	{#if invitation.undeliverable}
		<Badge variant="destructive">{m.invitations_status_undeliverable()}</Badge>
	{:else}
		<Badge variant="secondary">{m.invitations_status_pending()}</Badge>
	{/if}
	<span class="text-caption text-muted-foreground">
		{m.invitations_expires({ date: formatDate(invitation.expiresAt) })}
	</span>
{/snippet}

{#if canceling}
	{@render cancellation(canceling)}
{/if}

{#snippet cancellation(invitation: Invitation)}
	{const cancel = $derived(cancelInvitation.for(invitation.id))}
	<ConfirmDialog
		bind:open={confirming}
		form={cancel}
		title={m.invitations_cancel_title({ email: invitation.email })}
		description={m.invitations_cancel_description()}
		confirm={m.invitations_cancel_confirm()}
		succeeded={m.invitations_canceled()}
		failed={m.invitations_cancel_failed()}
		updates={() => {
			// It disappears at once, and comes back if the server refuses.
			const { id } = invitation;
			return [
				getMembers().withOverride((current) => ({
					...current,
					invitations: current.invitations.filter((each) => each.id !== id)
				}))
			];
		}}
	>
		<Input {...cancel.fields.id.as('hidden', invitation.id)} />
	</ConfirmDialog>
{/snippet}

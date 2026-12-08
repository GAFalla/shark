<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { formatDate } from '#lib/format.ts';
	import { roleName } from '#lib/roles.ts';
	import { cancelInvitation, getMembers } from './members.remote.ts';

	type Invitation = Awaited<ReturnType<typeof getMembers>>['invitations'][number];

	let { invitations }: { invitations: Invitation[] } = $props();
	const uid = $props.id();
</script>

<section class="grid gap-stack" aria-labelledby="{uid}-heading">
	<h2 id="{uid}-heading" class="text-subheading">{m.invitations_pending_heading()}</h2>
	<Table.Root>
		<Table.Header>
			<Table.Row>
				<Table.Head>{m.members_column_email()}</Table.Head>
				<Table.Head>{m.invitations_column_status()}</Table.Head>
				<Table.Head><span class="sr-only">{m.members_column_actions()}</span></Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#each invitations as invitation (invitation.id)}
				{const cancel = $derived(cancelInvitation.for(invitation.id))}
				<Table.Row>
					<!-- The role sits under the address, so the table fits a phone without scrolling. -->
					<Table.Cell class="whitespace-normal">
						<span class="grid">
							<span class="font-medium wrap-anywhere">{invitation.email}</span>
							<span class="text-caption text-muted-foreground">{roleName(invitation.role)}</span>
						</span>
					</Table.Cell>
					<Table.Cell>
						<span class="grid justify-items-start gap-1">
							{#if invitation.undeliverable}
								<Badge variant="destructive">{m.invitations_status_undeliverable()}</Badge>
							{:else}
								<Badge variant="secondary">{m.invitations_status_pending()}</Badge>
							{/if}
							<span class="text-caption text-muted-foreground">
								{m.invitations_expires({ date: formatDate(invitation.expiresAt) })}
							</span>
						</span>
					</Table.Cell>
					<Table.Cell class="text-right">
						{#if invitation.canCancel}
							<form
								{...cancel.enhance(async (form) => {
									try {
										// It disappears at once, and comes back if the server refuses.
										await form.submit().updates(
											getMembers().withOverride((current) => ({
												...current,
												invitations: current.invitations.filter(({ id }) => id !== invitation.id)
											}))
										);
										toast.success(m.invitations_canceled());
									} catch (caught) {
										toastFailure(m.invitations_cancel_failed(), caught);
									}
								})}
							>
								<Input {...cancel.fields.id.as('hidden', invitation.id)} />
								<Button
									type="submit"
									variant="outline"
									size="sm"
									aria-label={m.invitations_cancel_label({ email: invitation.email })}
								>
									{m.invitations_cancel()}
								</Button>
							</form>
						{/if}
					</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>
</section>

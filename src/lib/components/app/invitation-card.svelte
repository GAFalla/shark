<!--
@component
Asks someone to accept or decline an invitation to a workspace, and says who sent it and what
role it gives. The home page and the page an invitation email links to both show it.
-->

<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import ConfirmDialog from '#lib/components/forms/confirm-dialog.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { formatDate } from '#lib/format.ts';
	import { acceptInvitation, declineInvitation } from '#lib/invitations.remote.ts';
	import { roleName, type WorkspaceRole } from '#lib/roles.ts';

	let {
		invitation,
		onAccepted
	}: {
		/** An open invitation to the user, from getMyInvitations() in src/lib/invitations.remote.ts. */
		invitation: {
			id: string;
			workspaceName: string;
			inviterName: string;
			role: WorkspaceRole;
			expiresAt: Date;
		};
		/** Runs after the user has joined. Accepting already switches them to the workspace. */
		onAccepted?: () => unknown;
	} = $props();

	const accept = $derived(acceptInvitation.for(invitation.id));
	const decline = $derived(declineInvitation.for(invitation.id));
	const busy = $derived(!!accept.pending || !!decline.pending);
	const workspace = $derived(invitation.workspaceName);

	let declining = $state(false);
</script>

<Card.Root>
	<Card.Header>
		<Card.Title>{m.invitation_heading({ workspace })}</Card.Title>
		<Card.Description>
			{m.invitation_summary({
				inviter: invitation.inviterName,
				workspace,
				role: roleName(invitation.role)
			})}
			{m.invitation_expires({ date: formatDate(invitation.expiresAt) })}
		</Card.Description>
	</Card.Header>
	<Card.Footer class="gap-2">
		<form
			{...accept.enhance(async (form) => {
				try {
					if (await form.submit()) {
						toast.success(m.invitation_accepted({ workspace }));
						await onAccepted?.();
					}
				} catch (caught) {
					toastFailure(m.invitation_accept_failed(), caught);
				}
			})}
		>
			<Input {...accept.fields.id.as('hidden', invitation.id)} />
			<Button type="submit" disabled={busy} aria-label={m.invitation_accept_label({ workspace })}>
				{#if accept.pending}<Spinner role="presentation" aria-hidden="true" />{/if}
				{m.invitation_accept()}
			</Button>
		</form>
		<Button
			variant="outline"
			disabled={busy}
			aria-label={m.invitation_decline_label({ workspace })}
			onclick={() => (declining = true)}
		>
			{#if decline.pending}<Spinner role="presentation" aria-hidden="true" />{/if}
			{m.invitation_decline()}
		</Button>
	</Card.Footer>
</Card.Root>

<ConfirmDialog
	bind:open={declining}
	form={decline}
	title={m.invitation_decline_title({ workspace })}
	description={m.invitation_decline_description({ inviter: invitation.inviterName })}
	confirm={m.invitation_decline()}
	succeeded={m.invitation_declined()}
	failed={m.invitation_decline_failed()}
>
	<Input {...decline.fields.id.as('hidden', invitation.id)} />
</ConfirmDialog>

<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { invitedRoles, roleName } from '#lib/roles.ts';
	import { inviteMember } from './members.remote.ts';
	import { inviteSchema } from './members.schema.ts';

	const uid = $props.id();
	const { email, role } = inviteMember.fields;
	let chosenRole = $state<string>('member');
</script>

<section class="grid gap-stack" aria-labelledby="{uid}-heading">
	<div class="grid gap-1">
		<h2 id="{uid}-heading" class="text-subheading">{m.invite_heading()}</h2>
		<p class="text-body text-muted-foreground">{m.invite_description()}</p>
	</div>
	<form
		{...inviteMember.preflight(inviteSchema).enhance(async (form) => {
			// Read from the form itself: the address is cleared when the form resets below.
			const address = new FormData(form.element).get(email.as('email').name);
			try {
				if (await form.submit()) {
					form.element.reset();
					toast.success(
						m.invite_sent({ email: typeof address === 'string' ? address.trim() : '' })
					);
				}
			} catch (caught) {
				toastFailure(m.invite_failed(), caught);
			}
		})}
		novalidate
		class="grid gap-stack"
	>
		<div class="flex flex-wrap items-start gap-field">
			<div class="grid flex-1 gap-field">
				<Label for="{uid}-email">{m.field_email()}</Label>
				<Input id="{uid}-email" autocomplete="off" {...email.as('email')} />
				{#each email.issues() as issue (issue.message)}
					<p class="text-body text-destructive">{issue.message}</p>
				{/each}
			</div>
			<div class="grid gap-field">
				<Label id="{uid}-role-label">{m.invite_role_label()}</Label>
				<!-- The select keeps its value in a hidden input named after the field, so the form
				sends it like any other. -->
				<Select.Root type="single" name={role.as('select').name} bind:value={chosenRole}>
					<Select.Trigger class="w-36" aria-labelledby="{uid}-role-label">
						{roleName(chosenRole === 'admin' ? 'admin' : 'member')}
					</Select.Trigger>
					<Select.Content>
						{#each invitedRoles as option (option)}
							<Select.Item value={option} label={roleName(option)}>{roleName(option)}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
				{#each role.issues() as issue (issue.message)}
					<p class="text-body text-destructive">{issue.message}</p>
				{/each}
			</div>
		</div>
		<Button type="submit" class="justify-self-start" disabled={!!inviteMember.pending}>
			{#if inviteMember.pending}<Spinner role="presentation" aria-hidden="true" />{/if}
			{inviteMember.pending ? m.invite_sending() : m.invite_submit()}
		</Button>
	</form>
</section>

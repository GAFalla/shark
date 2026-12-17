<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import PageSection from '#lib/components/page/page-section.svelte';
	import FormField from '#lib/components/forms/form-field.svelte';
	import { formValidation } from '#lib/form-validation.svelte.ts';
	import FormRadioGroup from '#lib/components/forms/form-radio-group.svelte';
	import { invitedRoles, roleName } from '#lib/roles.ts';
	import { inviteMember } from './members.remote.ts';
	import { inviteSchema } from './members.schema.ts';

	const { email, role } = inviteMember.fields;

	/** What each role someone can be invited to may do, least first. Every one needs saying. */
	const allows = {
		member: m.invite_role_member,
		admin: m.invite_role_admin
	} satisfies Record<(typeof invitedRoles)[number], () => string>;
	const roles = Object.entries(allows).map(([value, description]) => ({
		value,
		label: roleName(value as keyof typeof allows),
		description: description()
	}));
</script>

<PageSection title={m.invite_heading()} description={m.invite_description()}>
	<form
		{...inviteMember.enhance(async (form) => {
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
		{@attach formValidation(inviteMember, inviteSchema)}
		novalidate
		class="grid gap-stack"
	>
		<FormField label={m.field_email()} issues={email.issues()}>
			{#snippet control(attributes)}
				<Input {...attributes} autocomplete="off" {...email.as('email')} />
			{/snippet}
		</FormField>
		<!-- Radios, not a list that opens: there are two, and each needs saying what it allows. -->
		<FormRadioGroup
			label={m.invite_role_label()}
			name={role.as('select').name}
			issues={role.issues()}
			options={roles}
			initial="member"
		/>
		<Button type="submit" class="justify-self-start" disabled={!!inviteMember.pending}>
			{#if inviteMember.pending}<Spinner role="presentation" aria-hidden="true" />{/if}
			{inviteMember.pending ? m.invite_sending() : m.invite_submit()}
		</Button>
	</form>
</PageSection>

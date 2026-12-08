<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import FormField from '#lib/components/forms/form-field.svelte';
	import { formValidation } from '#lib/form-validation.svelte.ts';
	import { PASSWORD_MIN_LENGTH } from '#lib/auth.schema.ts';
	import { changePassword } from './account.remote.ts';
	import { changePasswordSchema } from './account.schema.ts';

	const uid = $props.id();
	const { _currentPassword, _newPassword } = changePassword.fields;
</script>

<Card.Root>
	<Card.Header>
		<Card.Title><h2 id="{uid}-heading">{m.account_password_heading()}</h2></Card.Title>
		<Card.Description>{m.account_password_description()}</Card.Description>
	</Card.Header>
	<Card.Content>
		<form
			{...changePassword.enhance(async (form) => {
				try {
					if (await form.submit()) {
						form.element.reset();
						toast.success(m.account_password_changed());
					}
				} catch (caught) {
					toastFailure(m.account_password_failed(), caught);
				}
			})}
			{@attach formValidation(changePassword, changePasswordSchema, {
				// Passwords are quick to type again, and a half-typed one is better lost than kept.
				warnBeforeLeaving: false
			})}
			novalidate
			aria-labelledby="{uid}-heading"
			class="grid gap-stack"
		>
			<FormField label={m.account_password_current()} issues={_currentPassword.issues()}>
				{#snippet control(attributes)}
					<Input
						{...attributes}
						autocomplete="current-password"
						{..._currentPassword.as('password')}
					/>
				{/snippet}
			</FormField>
			<FormField
				label={m.account_password_new()}
				description={m.password_hint({ min: PASSWORD_MIN_LENGTH })}
				issues={_newPassword.issues()}
			>
				{#snippet control(attributes)}
					<Input {...attributes} autocomplete="new-password" {..._newPassword.as('password')} />
				{/snippet}
			</FormField>
			<Button type="submit" class="justify-self-start" disabled={!!changePassword.pending}>
				{m.account_password_submit()}
			</Button>
		</form>
	</Card.Content>
</Card.Root>

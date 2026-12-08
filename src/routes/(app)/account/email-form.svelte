<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import FormField from '#lib/components/forms/form-field.svelte';
	import { formValidation } from '#lib/form-validation.svelte.ts';
	import { changeEmail } from './account.remote.ts';
	import { changeEmailSchema } from './account.schema.ts';

	let { email: current }: { email: string } = $props();

	const uid = $props.id();
	const { email } = changeEmail.fields;
</script>

<Card.Root>
	<Card.Header>
		<Card.Title><h2 id="{uid}-heading">{m.account_email_heading()}</h2></Card.Title>
		<Card.Description>{m.account_email_description({ email: current })}</Card.Description>
	</Card.Header>
	<Card.Content>
		<form
			{...changeEmail.preflight(changeEmailSchema).enhance(async (form) => {
				try {
					if (await form.submit()) {
						form.element.reset();
						// The approval goes to the address they have now.
						toast.success(m.account_email_sent({ email: current }));
					}
				} catch (caught) {
					toastFailure(m.account_email_failed(), caught);
				}
			})}
			{@attach formValidation(changeEmail)}
			novalidate
			aria-labelledby="{uid}-heading"
			class="grid gap-stack"
		>
			<FormField label={m.account_email_label()} issues={email.issues()}>
				{#snippet control(attributes)}
					<Input {...attributes} autocomplete="email" {...email.as('email')} />
				{/snippet}
			</FormField>
			<Button type="submit" class="justify-self-start" disabled={!!changeEmail.pending}>
				{m.account_email_submit()}
			</Button>
		</form>
	</Card.Content>
</Card.Root>

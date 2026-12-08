<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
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
			{...changePassword.preflight(changePasswordSchema).enhance(async (form) => {
				try {
					if (await form.submit()) {
						form.element.reset();
						toast.success(m.account_password_changed());
					}
				} catch (caught) {
					toastFailure(m.account_password_failed(), caught);
				}
			})}
			novalidate
			aria-labelledby="{uid}-heading"
			class="grid gap-stack"
		>
			<div class="grid gap-field">
				<Label for="{uid}-current">{m.account_password_current()}</Label>
				<Input
					id="{uid}-current"
					autocomplete="current-password"
					{..._currentPassword.as('password')}
				/>
				{#each _currentPassword.issues() as issue (issue.message)}
					<p class="text-body text-destructive">{issue.message}</p>
				{/each}
			</div>
			<div class="grid gap-field">
				<Label for="{uid}-new">{m.account_password_new()}</Label>
				<Input
					id="{uid}-new"
					autocomplete="new-password"
					aria-describedby="{uid}-new-hint"
					{..._newPassword.as('password')}
				/>
				<p id="{uid}-new-hint" class="text-caption text-muted-foreground">
					{m.password_hint({ min: PASSWORD_MIN_LENGTH })}
				</p>
				{#each _newPassword.issues() as issue (issue.message)}
					<p class="text-body text-destructive">{issue.message}</p>
				{/each}
			</div>
			<Button type="submit" class="justify-self-start" disabled={!!changePassword.pending}>
				{m.account_password_submit()}
			</Button>
		</form>
	</Card.Content>
</Card.Root>

<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { renameAccount } from './account.remote.ts';
	import { renameSchema } from './account.schema.ts';

	let { name: current }: { name: string } = $props();

	const uid = $props.id();
	const { name } = renameAccount.fields;
</script>

<Card.Root>
	<Card.Header>
		<Card.Title><h2 id="{uid}-heading">{m.account_name_heading()}</h2></Card.Title>
		<Card.Description>{m.account_name_description()}</Card.Description>
	</Card.Header>
	<Card.Content>
		<form
			{...renameAccount.preflight(renameSchema).enhance(async (form) => {
				try {
					if (await form.submit()) toast.success(m.account_name_saved());
				} catch (caught) {
					toastFailure(m.account_name_failed(), caught);
				}
			})}
			novalidate
			aria-labelledby="{uid}-heading"
			class="grid gap-stack"
		>
			<div class="grid gap-field">
				<Label for="{uid}-name">{m.field_name()}</Label>
				<Input id="{uid}-name" autocomplete="name" {...name.as('text', current)} />
				{#each name.issues() as issue (issue.message)}
					<p class="text-body text-destructive">{issue.message}</p>
				{/each}
			</div>
			<Button type="submit" class="justify-self-start" disabled={!!renameAccount.pending}>
				{m.account_name_save()}
			</Button>
		</form>
	</Card.Content>
</Card.Root>

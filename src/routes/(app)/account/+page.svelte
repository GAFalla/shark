<script lang="ts">
	import InfoIcon from '@lucide/svelte/icons/info';
	import { page } from '$app/state';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getAccount } from './account.remote.ts';
	import DeleteAccount from './delete-account.svelte';
	import ChangeEmail from './change-email.svelte';
	import ChangeName from './change-name.svelte';
	import ChangePassword from './change-password.svelte';

	const account = $derived(await getAccount());

	// Set by the links in the emails that change the address (src/routes/(open)/verify-email/).
	const notices: Record<string, () => string> = {
		'email-change-approved': m.account_notice_email_change_approved,
		'email-changed': m.account_notice_email_changed,
		'email-link-expired': m.account_notice_email_link_expired
	};
	const notice = $derived(notices[page.url.searchParams.get('notice') ?? '']?.());
</script>

<svelte:head>
	<title>{m.page_title({ page: m.account_heading() })}</title>
</svelte:head>

<header class="grid gap-1">
	<h1 class="text-heading">{m.account_heading()}</h1>
	<p class="text-body text-muted-foreground">{m.account_description()}</p>
</header>

{#if notice}
	<Alert.Root role="status">
		<InfoIcon />
		<Alert.Description>{notice}</Alert.Description>
	</Alert.Root>
{/if}

<!-- The page only shows what is saved: each change is made in a dialog its row opens. -->
<Item.Group class="gap-2">
	<ChangeName name={account.name} />
	<ChangeEmail email={account.email} />
	<ChangePassword />
	<DeleteAccount blockedBy={account.deletion.blockedBy} deletes={account.deletion.deletes} />
</Item.Group>

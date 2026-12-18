<script lang="ts">
	import InfoIcon from '@lucide/svelte/icons/info';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import SignInForm from '#lib/components/auth/sign-in-form.svelte';
	import PublicPage from '#lib/components/page/public-page.svelte';

	// Set by the pages that send people here after they have done something.
	const notices: Record<string, () => string> = {
		'password-changed': m.sign_in_notice_password_changed,
		'link-expired': m.sign_in_notice_link_expired,
		'account-deleted': m.sign_in_notice_account_deleted
	};
	const message = $derived(notices[page.url.searchParams.get('notice') ?? '']?.());
</script>

<PublicPage title={m.sign_in_heading()} description={m.sign_in_description()}>
	{#snippet notice()}
		{#if message}
			<Alert.Root role="status">
				<InfoIcon />
				<Alert.Description>{message}</Alert.Description>
			</Alert.Root>
		{/if}
	{/snippet}
	<SignInForm returnTo={page.url.searchParams.get('redirectTo') ?? ''} />
</PublicPage>

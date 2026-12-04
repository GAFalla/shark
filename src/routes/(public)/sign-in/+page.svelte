<script lang="ts">
	import InfoIcon from '@lucide/svelte/icons/info';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import SignInForm from '#lib/components/auth/sign-in-form.svelte';

	// Set by the pages that send people here after they have done something.
	const notices: Record<string, () => string> = {
		'password-changed': m.sign_in_notice_password_changed,
		'link-expired': m.sign_in_notice_link_expired,
		'account-deleted': m.sign_in_notice_account_deleted
	};
	const notice = $derived(notices[page.url.searchParams.get('notice') ?? '']?.());
</script>

<svelte:head>
	<title>{m.page_title({ page: m.sign_in_heading() })}</title>
</svelte:head>

<main class="flex min-h-dvh flex-col items-center justify-center gap-stack p-gutter">
	<h1 class="sr-only">{m.sign_in_heading()}</h1>
	{#if notice}
		<Alert.Root class="w-full max-w-sm" role="status">
			<InfoIcon />
			<Alert.Description>{notice}</Alert.Description>
		</Alert.Root>
	{/if}
	<SignInForm returnTo={page.url.searchParams.get('redirectTo') ?? ''} />
</main>

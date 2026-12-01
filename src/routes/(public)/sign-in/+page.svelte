<script lang="ts">
	import { page } from '$app/state';
	import SignInForm from '#lib/components/auth/sign-in-form.svelte';

	// Set by the pages that send people here after they have done something.
	const notices: Record<string, string> = {
		'password-changed': 'Your password has been changed. Sign in with the new one.',
		'link-expired': 'That link has expired or has already been used. Sign in to be sent a new one.'
	};
	const notice = $derived(notices[page.url.searchParams.get('notice') ?? '']);
</script>

<svelte:head>
	<title>Sign in · shark</title>
</svelte:head>

<main class="flex min-h-dvh flex-col items-center justify-center gap-stack p-gutter">
	<h1 class="sr-only">Sign in</h1>
	{#if notice}
		<p class="w-full max-w-sm text-body" role="status">{notice}</p>
	{/if}
	<SignInForm returnTo={page.url.searchParams.get('redirectTo') ?? ''} />
</main>

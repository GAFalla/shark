<script lang="ts">
	import SignUpForm from '#lib/components/auth/sign-up-form.svelte';
	import PublicPage from '#lib/components/page/public-page.svelte';
	import { m } from '#lib/paraglide/messages.js';
</script>

<PublicPage title={m.sign_up_heading()} description={m.sign_up_description()}>
	<SignUpForm />
</PublicPage>

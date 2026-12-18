<script lang="ts">
	import PublicPage from '#lib/components/page/public-page.svelte';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
</script>

<PublicPage title={m.check_email_heading()} description={m.check_email_description()}>
	<Card.Content>
		<p class="text-body text-muted-foreground">
			{m.check_email_help()}
		</p>
	</Card.Content>
	<Card.Footer>
		<Button variant="outline" href={resolve('/(public)/sign-in')}>
			{m.check_email_sign_in()}
		</Button>
	</Card.Footer>
</PublicPage>

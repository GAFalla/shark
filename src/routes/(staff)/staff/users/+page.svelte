<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import UserSearchIcon from '@lucide/svelte/icons/user-search';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import FormField from '#lib/components/forms/form-field.svelte';
	import Page from '#lib/components/page/page.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import UsersTable from './users-table.svelte';
	import { findUsers } from './users.remote.ts';
	import { SEARCH_MAX_LENGTH } from './users.schema.ts';

	// The search is in the address, so a search can be shared, reloaded and gone back to.
	const search = $derived((page.url.searchParams.get('q') ?? '').slice(0, SEARCH_MAX_LENGTH));
	const found = $derived(await findUsers({ search }));
</script>

<Page
	title={m.users_heading()}
	description={m.users_description()}
	search={search || undefined}
	width="wide"
>
	<!-- A plain GET form: searching changes the address, and SvelteKit loads the page for it. -->
	<form method="get" role="search" class="flex items-end gap-2">
		<FormField label={m.users_search_label()} class="flex-1">
			{#snippet control(attributes)}
				<Input
					{...attributes}
					type="search"
					name="q"
					value={search}
					maxlength={SEARCH_MAX_LENGTH}
					autocomplete="off"
				/>
			{/snippet}
		</FormField>
		<Button type="submit" variant="outline">
			<SearchIcon aria-hidden="true" />
			{m.users_search()}
		</Button>
	</form>

	{#if found.users.length}
		<UsersTable users={found.users} {search} />
		{#if found.more}
			<p class="text-caption text-muted-foreground" role="status">
				{m.users_more({ count: found.users.length })}
			</p>
		{/if}
	{:else}
		<Empty.Root>
			<Empty.Header>
				<Empty.Media variant="icon"><UserSearchIcon /></Empty.Media>
				<Empty.Title>{m.users_none_title()}</Empty.Title>
				<Empty.Description>{m.users_none_description({ search })}</Empty.Description>
			</Empty.Header>
			<!-- A way on from nothing: the search stays above to change, or this starts again. -->
			<Empty.Content>
				<Button variant="outline" href={resolve('/(staff)/staff/users')}>
					{m.users_search_clear()}
				</Button>
			</Empty.Content>
		</Empty.Root>
	{/if}
</Page>

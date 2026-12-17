<script lang="ts">
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import { toast } from 'svelte-sonner';
	import ActionDialog from '#lib/components/forms/action-dialog.svelte';
	import FormField from '#lib/components/forms/form-field.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { formatDate } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import { banUser, findUsers, unbanUser } from './users.remote.ts';
	import { banSchema } from './users.schema.ts';

	type User = Awaited<ReturnType<typeof findUsers>>['users'][number];

	let {
		users,
		search
	}: {
		users: User[];
		/** What the list was searched for, so a change brings this list up to date. */
		search: string;
	} = $props();

	/** The user being banned, while the dialog is open or closing. */
	let banning = $state<User>();
	let confirming = $state(false);

	function confirmBan(user: User) {
		banning = user;
		confirming = true;
	}

	async function unban(user: User) {
		try {
			// They show as unbanned at once, and go back if the server refuses.
			await unbanUser({ userId: user.id, search }).updates(
				findUsers({ search }).withOverride((current) => ({
					...current,
					users: current.users.map((each) =>
						each.id === user.id
							? {
									...each,
									banned: false,
									banReason: null,
									canUnban: false,
									// As the policy would answer; the server's answer replaces it.
									canBan: !each.isStaff && !each.you
								}
							: each
					)
				}))
			);
			toast.success(m.users_unbanned({ name: user.name }));
		} catch (caught) {
			toastFailure(m.users_unban_failed(), caught);
		}
	}
</script>

<Table.Root>
	<Table.Header>
		<Table.Row>
			<Table.Head>{m.users_column_name()}</Table.Head>
			<Table.Head>{m.users_column_status()}</Table.Head>
			<Table.Head class="hidden @2xl:table-cell">{m.users_column_joined()}</Table.Head>
			<Table.Head class="hidden text-right @2xl:table-cell">
				{m.users_column_workspaces()}
			</Table.Head>
			<Table.Head><span class="sr-only">{m.users_column_actions()}</span></Table.Head>
		</Table.Row>
	</Table.Header>
	<Table.Body>
		{#each users as user (user.id)}
			<Table.Row>
				<!-- The address sits under the name, so the table fits a phone without scrolling. -->
				<Table.Cell class="whitespace-normal">
					<span class="grid">
						<span class="font-medium">
							{user.you ? m.users_you({ name: user.name }) : user.name}
						</span>
						<span class="text-caption wrap-anywhere text-muted-foreground">{user.email}</span>
					</span>
				</Table.Cell>
				<Table.Cell class="whitespace-normal">
					<span class="grid justify-items-start gap-1">
						<span class="flex flex-wrap gap-1">
							{#if user.isStaff}<Badge variant="secondary">{m.users_status_staff()}</Badge>{/if}
							{#if user.banned}<Badge variant="destructive">{m.users_status_banned()}</Badge>{/if}
							{#if !user.emailVerified}
								<Badge variant="outline">{m.users_status_unverified()}</Badge>
							{/if}
						</span>
						{#if user.banReason}
							<span class="text-caption wrap-anywhere text-muted-foreground">
								{m.users_ban_reason_shown({ reason: user.banReason })}
							</span>
						{/if}
					</span>
				</Table.Cell>
				<Table.Cell class="hidden @2xl:table-cell">{formatDate(user.joinedAt)}</Table.Cell>
				<Table.Cell class="hidden text-right @2xl:table-cell">{user.workspaces}</Table.Cell>
				<Table.Cell class="text-right">
					{#if user.canBan || user.canUnban}
						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<Button
										variant="ghost"
										size="icon-sm"
										aria-label={m.users_actions_label({ name: user.name })}
										{...props}
									>
										<EllipsisIcon />
									</Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="end">
								{#if user.canUnban}
									<DropdownMenu.Item onSelect={() => unban(user)}>
										{m.users_unban()}
									</DropdownMenu.Item>
								{:else}
									<DropdownMenu.Item variant="destructive" onSelect={() => confirmBan(user)}>
										{m.users_ban()}
									</DropdownMenu.Item>
								{/if}
							</DropdownMenu.Content>
						</DropdownMenu.Root>
					{/if}
				</Table.Cell>
			</Table.Row>
		{/each}
	</Table.Body>
</Table.Root>

{#if banning}
	{@render banDialog(banning)}
{/if}

<!-- The user is a parameter, so the dialog keeps showing them while it closes, even if
	`banning` changes. -->
{#snippet banDialog(user: User)}
	<ActionDialog
		bind:open={confirming}
		form={banUser}
		schema={banSchema}
		title={m.users_ban_title({ name: user.name })}
		description={m.users_ban_description()}
		submit={m.users_ban_submit()}
		submitting={m.users_ban_pending()}
		failed={m.users_ban_failed()}
		onsuccess={() => toast.success(m.users_banned({ name: user.name }))}
	>
		<Input {...banUser.fields.userId.as('hidden', user.id)} />
		<Input {...banUser.fields.search.as('hidden', search)} />
		<FormField
			label={m.users_ban_reason()}
			description={m.users_ban_reason_hint()}
			issues={banUser.fields.reason.issues()}
		>
			{#snippet control(attributes)}
				<Input {...attributes} {...banUser.fields.reason.as('text')} />
			{/snippet}
		</FormField>
	</ActionDialog>
{/snippet}

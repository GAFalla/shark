<!--
@component
The sidebar's header: shows the workspace in use, and lists the person's others to switch to,
with creating and leaving one.
-->

<script lang="ts">
	import { tick } from 'svelte';
	import { toast } from 'svelte-sonner';
	import ChevronsUpDownIcon from '@lucide/svelte/icons/chevrons-up-down';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import ConfirmDialog from '#lib/components/forms/confirm-dialog.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import FormField from '#lib/components/forms/form-field.svelte';
	import ActionDialog from '#lib/components/forms/action-dialog.svelte';
	import { discardingUnsaved } from '#lib/unsaved-changes.svelte.ts';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { createWorkspace, leaveWorkspace, switchWorkspace } from '#lib/workspaces.remote.ts';
	import { createWorkspaceSchema } from '#lib/workspaces.schema.ts';

	let {
		workspaces,
		canCreate,
		leave
	}: {
		/** The user's workspaces, from getWorkspaces() in src/lib/workspaces.remote.ts. */
		workspaces: { id: string; name: string; current: boolean }[];
		/** Whether to offer "New workspace". */
		canCreate: boolean;
		/** Whether they may leave the current workspace, and if not, why. */
		leave: { canLeave: boolean; blocker?: 'last-owner' | 'only-workspace' };
	} = $props();

	const uid = $props.id();
	const current = $derived(workspaces.find((workspace) => workspace.current));
	const { name } = createWorkspace.fields;

	let menuOpen = $state(false);
	let creating = $state(false);
	let leaving = $state(false);

	const leaveBlocked = $derived(
		leave.blocker === 'last-owner'
			? m.workspace_leave_blocked_last_owner()
			: leave.blocker === 'only-workspace'
				? m.workspace_leave_blocked_only_workspace()
				: undefined
	);
	let chosen = $state('');
	let switchForm = $state<HTMLFormElement>();

	/** Switches through the hidden form below, so switching stays a remote form. */
	async function choose(id: string) {
		// Close the menu first: the page reloads its data behind it while the switch happens.
		menuOpen = false;
		if (id === current?.id) return;
		chosen = id;
		await tick();
		switchForm?.requestSubmit();
	}
</script>

<DropdownMenu.Root bind:open={menuOpen}>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Sidebar.MenuButton size="lg" {...props}>
				<span class="sr-only">{m.workspace_switch()}</span>
				<span class="grid flex-1 text-left">
					<span class="text-subheading">{m.app_name()}</span>
					<span class="truncate text-caption text-muted-foreground">{current?.name}</span>
				</span>
				<ChevronsUpDownIcon class="ml-auto" />
			</Sidebar.MenuButton>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="start">
		<DropdownMenu.Group>
			<DropdownMenu.GroupHeading>{m.workspaces_heading()}</DropdownMenu.GroupHeading>
			<DropdownMenu.RadioGroup value={current?.id} onValueChange={(id: string) => choose(id)}>
				{#each workspaces as workspace (workspace.id)}
					<DropdownMenu.RadioItem value={workspace.id}>{workspace.name}</DropdownMenu.RadioItem>
				{/each}
			</DropdownMenu.RadioGroup>
		</DropdownMenu.Group>
		{#if canCreate}
			<DropdownMenu.Separator />
			<DropdownMenu.Item onSelect={() => (creating = true)}>
				<PlusIcon />
				{m.workspace_new()}
			</DropdownMenu.Item>
		{/if}
		<DropdownMenu.Separator />
		<DropdownMenu.Item
			variant="destructive"
			disabled={!leave.canLeave}
			aria-describedby={leaveBlocked ? `${uid}-leave-blocked` : undefined}
			onSelect={() => (leaving = true)}
		>
			<LogOutIcon />
			{m.workspace_leave()}
		</DropdownMenu.Item>
		{#if leaveBlocked}
			<p id="{uid}-leave-blocked" class="max-w-56 px-2 pb-1 text-caption text-muted-foreground">
				{leaveBlocked}
			</p>
		{/if}
	</DropdownMenu.Content>
</DropdownMenu.Root>

<form
	{...switchWorkspace.enhance(async (form) => {
		try {
			// What is typed on the pages belongs to this workspace.
			if (await discardingUnsaved(m.workspace_switch_discard())) await form.submit();
		} catch (caught) {
			toastFailure(m.workspace_switch_failed(), caught);
		}
	})}
	hidden
	{@attach (form: HTMLFormElement) => void (switchForm = form)}
>
	<Input {...switchWorkspace.fields.workspaceId.as('hidden', chosen)} />
</form>

<ActionDialog
	bind:open={creating}
	form={createWorkspace}
	schema={createWorkspaceSchema}
	title={m.workspace_new_title()}
	description={m.workspace_new_description()}
	submit={m.workspace_create()}
	submitting={m.workspace_creating()}
	failed={m.workspace_create_failed()}
	before={() => discardingUnsaved(m.workspace_create_discard())}
	onsuccess={() => toast.success(m.workspace_created())}
>
	<FormField label={m.workspace_name_label()} issues={name.issues()}>
		{#snippet control(attributes)}
			<Input {...attributes} autocomplete="off" {...name.as('text')} />
		{/snippet}
	</FormField>
</ActionDialog>

<ConfirmDialog
	bind:open={leaving}
	form={leaveWorkspace}
	title={m.workspace_leave_title({ workspace: current?.name ?? '' })}
	description={m.workspace_leave_description()}
	confirm={m.workspace_leave_confirm()}
	succeeded={m.workspace_left({ workspace: current?.name ?? '' })}
	failed={m.workspace_leave_failed()}
	before={() => discardingUnsaved(m.workspace_leave_discard())}
/>

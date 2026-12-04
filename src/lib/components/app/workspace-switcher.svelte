<script lang="ts">
	import { tick } from 'svelte';
	import { toast } from 'svelte-sonner';
	import ChevronsUpDownIcon from '@lucide/svelte/icons/chevrons-up-down';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { m } from '#lib/paraglide/messages.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { createWorkspace, switchWorkspace } from '#lib/workspaces.remote.ts';
	import { createWorkspaceSchema } from '#lib/workspaces.schema.ts';

	let {
		workspaces,
		canCreate
	}: {
		/** The user's workspaces, from getWorkspaces() in src/lib/workspaces.remote.ts. */
		workspaces: { id: string; name: string; current: boolean }[];
		/** Whether to offer "New workspace". */
		canCreate: boolean;
	} = $props();

	const uid = $props.id();
	const current = $derived(workspaces.find((workspace) => workspace.current));
	const { name } = createWorkspace.fields;

	let menuOpen = $state(false);
	let creating = $state(false);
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
	</DropdownMenu.Content>
</DropdownMenu.Root>

<form
	{...switchWorkspace.enhance(async (form) => {
		try {
			await form.submit();
		} catch {
			toast.error(m.workspace_switch_failed());
		}
	})}
	hidden
	{@attach (form: HTMLFormElement) => void (switchForm = form)}
>
	<Input {...switchWorkspace.fields.workspaceId.as('hidden', chosen)} />
</form>

<Dialog.Root bind:open={creating}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>{m.workspace_new_title()}</Dialog.Title>
			<Dialog.Description>{m.workspace_new_description()}</Dialog.Description>
		</Dialog.Header>
		<form
			{...createWorkspace.preflight(createWorkspaceSchema).enhance(async (form) => {
				try {
					if (await form.submit()) {
						form.element.reset();
						creating = false;
						toast.success(m.workspace_created());
					}
				} catch {
					toast.error(m.workspace_create_failed());
				}
			})}
			novalidate
			class="grid gap-stack"
		>
			<div class="grid gap-field">
				<Label for="{uid}-name">{m.workspace_name_label()}</Label>
				<Input id="{uid}-name" autocomplete="off" {...name.as('text')} />
				{#each name.issues() as issue (issue.message)}
					<p class="text-body text-destructive">{issue.message}</p>
				{/each}
			</div>
			<Dialog.Footer>
				<Button type="submit" disabled={!!createWorkspace.pending}>
					{createWorkspace.pending ? m.workspace_creating() : m.workspace_create()}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>

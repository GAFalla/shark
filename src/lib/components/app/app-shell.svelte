<script lang="ts">
	import type { Snippet } from 'svelte';
	import ChevronsUpDownIcon from '@lucide/svelte/icons/chevrons-up-down';
	import HouseIcon from '@lucide/svelte/icons/house';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import ShieldIcon from '@lucide/svelte/icons/shield';
	import StickyNoteIcon from '@lucide/svelte/icons/sticky-note';
	import { resolve } from '$app/paths';
	import { navigating, page } from '$app/state';
	import { signOut } from '#lib/auth.remote.ts';
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';

	let {
		user,
		children
	}: {
		user: { name: string; email: string; isAdmin: boolean };
		children: Snippet;
	} = $props();

	// The pages in the sidebar. Add a page here when it should be reachable from everywhere.
	const links = $derived([
		{ href: resolve('/(app)'), label: 'Home', icon: HouseIcon },
		{ href: resolve('/(app)/notes'), label: 'Notes', icon: StickyNoteIcon },
		...(user.isAdmin ? [{ href: resolve('/(admin)/admin'), label: 'Admin', icon: ShieldIcon }] : [])
	]);

	const initials = $derived(
		user.name
			.split(/\s+/)
			.map((word) => word[0])
			.slice(0, 2)
			.join('')
			.toUpperCase()
	);

	let signOutForm = $state<HTMLFormElement>();
</script>

<Sidebar.Provider>
	<Sidebar.Root>
		<Sidebar.Header>
			<span class="px-2 text-subheading">shark</span>
		</Sidebar.Header>

		<Sidebar.Content>
			<Sidebar.Group>
				<Sidebar.GroupContent>
					<nav aria-label="Main">
						<Sidebar.Menu>
							{#each links as link (link.href)}
								<Sidebar.MenuItem>
									<Sidebar.MenuButton isActive={page.url.pathname === link.href}>
										{#snippet child({ props })}
											<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- every href above comes from resolve() -->
											<a
												href={link.href}
												aria-current={page.url.pathname === link.href ? 'page' : undefined}
												{...props}
											>
												<link.icon />
												<span>{link.label}</span>
											</a>
										{/snippet}
									</Sidebar.MenuButton>
								</Sidebar.MenuItem>
							{/each}
						</Sidebar.Menu>
					</nav>
				</Sidebar.GroupContent>
			</Sidebar.Group>
		</Sidebar.Content>

		<Sidebar.Footer>
			<Sidebar.Menu>
				<Sidebar.MenuItem>
					<DropdownMenu.Root>
						<DropdownMenu.Trigger>
							{#snippet child({ props })}
								<Sidebar.MenuButton size="lg" {...props}>
									<span class="sr-only">Account</span>
									<Avatar.Root class="size-8" aria-hidden="true">
										<Avatar.Fallback>{initials}</Avatar.Fallback>
									</Avatar.Root>
									<span class="grid flex-1 text-left">
										<span class="truncate text-body font-medium">{user.name}</span>
										<span class="truncate text-caption text-muted-foreground">{user.email}</span>
									</span>
									<ChevronsUpDownIcon class="ml-auto" />
								</Sidebar.MenuButton>
							{/snippet}
						</DropdownMenu.Trigger>
						<DropdownMenu.Content side="top" align="start">
							<DropdownMenu.Item onSelect={() => signOutForm?.requestSubmit()}>
								<LogOutIcon />
								Sign out
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
					<!-- The menu item above submits this form, so signing out stays a remote form. -->
					<form
						{...signOut}
						hidden
						{@attach (form: HTMLFormElement) => void (signOutForm = form)}
					></form>
				</Sidebar.MenuItem>
			</Sidebar.Menu>
		</Sidebar.Footer>
	</Sidebar.Root>

	<Sidebar.Inset>
		<header class="flex items-center gap-2 border-b border-border p-2">
			<Sidebar.Trigger />
			{#if navigating.to}
				<!-- The current page stays on screen until the next one has loaded its data. -->
				<span role="status" class="flex items-center gap-2">
					<Skeleton class="h-2 w-16" />
					<span class="sr-only">Loading</span>
				</span>
			{/if}
		</header>
		<!-- Sidebar.Inset is the page's <main>, so this is a plain container. -->
		<div class="mx-auto grid w-full max-w-2xl content-start gap-stack p-gutter">
			{@render children()}
		</div>
	</Sidebar.Inset>
</Sidebar.Provider>

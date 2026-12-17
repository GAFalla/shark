<!--
@component
The frame around every signed-in page: the sidebar with the workspace switcher, page links and
account menu, and the page itself. The layouts add it, so a page renders only its content.
-->

<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import ChevronsUpDownIcon from '@lucide/svelte/icons/chevrons-up-down';
	import HistoryIcon from '@lucide/svelte/icons/history';
	import HouseIcon from '@lucide/svelte/icons/house';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import UserIcon from '@lucide/svelte/icons/user';
	import MonitorIcon from '@lucide/svelte/icons/monitor';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import SunIcon from '@lucide/svelte/icons/sun';
	import NotebookTextIcon from '@lucide/svelte/icons/notebook-text';
	import ShieldUserIcon from '@lucide/svelte/icons/shield-user';
	import StickyNoteIcon from '@lucide/svelte/icons/sticky-note';
	import UsersIcon from '@lucide/svelte/icons/users';
	import { resolve } from '$app/paths';
	import { navigating, page } from '$app/state';
	import { signOut } from '#lib/auth.remote.ts';
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import { getLocale, locales, setLocale, type Locale } from '#lib/paraglide/runtime.js';
	import { parseTheme, showTheme, type Theme } from '#lib/theme.ts';
	import { getTheme, setTheme } from '#lib/theme.remote.ts';
	import { leaveApp } from '#lib/unsaved-changes.svelte.ts';
	import WorkspaceSwitcher from './workspace-switcher.svelte';

	let {
		user,
		theme,
		workspaces,
		children
	}: {
		/** From getUser() in src/lib/auth.remote.ts. */
		user: { name: string; email: string; isStaff: boolean; sections: string[] };
		/** The visitor's theme, from getTheme() in src/lib/theme.remote.ts. */
		theme: Theme;
		/** The user's workspaces, from getWorkspaces() in src/lib/workspaces.remote.ts. */
		workspaces: {
			list: ComponentProps<typeof WorkspaceSwitcher>['workspaces'];
			canCreate: boolean;
			leave: ComponentProps<typeof WorkspaceSwitcher>['leave'];
		};
		children: Snippet;
	} = $props();

	// The pages in the sidebar. Add a page here when it should be reachable from everywhere. Each
	// shows only to those who may open its section (src/lib/server/page-permissions.ts).
	const links = $derived([
		...[
			{ section: '/(app)', href: resolve('/(app)'), label: m.nav_home(), icon: HouseIcon },
			{
				section: '/(app)/notes',
				href: resolve('/(app)/notes'),
				label: m.nav_notes(),
				icon: StickyNoteIcon
			},
			{
				section: '/(app)/members',
				href: resolve('/(app)/members'),
				label: m.nav_members(),
				icon: UsersIcon
			},
			{
				section: '/(app)/activity',
				href: resolve('/(app)/activity'),
				label: m.nav_activity(),
				icon: HistoryIcon
			}
		].filter((link) => user.sections.includes(link.section)),
		// The staff pages, for the people who run the app.
		...(user.isStaff
			? [
					{
						href: resolve('/(staff)/staff/users'),
						label: m.nav_staff_users(),
						icon: ShieldUserIcon
					},
					{
						href: resolve('/(staff)/staff/notes'),
						label: m.nav_staff_notes(),
						icon: NotebookTextIcon
					}
				]
			: [])
	]);

	const initials = $derived(
		user.name
			.split(/\s+/)
			.map((word) => word[0])
			.slice(0, 2)
			.join('')
			.toUpperCase()
	);

	// Loads the sign-in page afresh, so whoever uses the tab next finds nothing typed before.
	async function signOutOfApp() {
		try {
			await signOut();
			leaveApp(resolve('/(public)/sign-in'));
		} catch (caught) {
			toastFailure(m.sign_out_failed(), caught);
		}
	}

	const themeOptions = [
		{ value: 'light', label: m.theme_light(), icon: SunIcon },
		{ value: 'dark', label: m.theme_dark(), icon: MoonIcon },
		{ value: 'system', label: m.theme_system(), icon: MonitorIcon }
	] as const;

	/** A language's name in that language, such as "Deutsch", so anyone can find their own. */
	const languageName = (locale: Locale) =>
		new Intl.DisplayNames([locale], { type: 'language' }).of(locale) ?? locale;

	async function chooseTheme(next: Theme) {
		const previous = theme;
		// The page changes at once; the cookie that keeps the choice is set on the server.
		showTheme(next);
		try {
			await setTheme(next).updates(getTheme().withOverride(() => next));
		} catch (caught) {
			showTheme(previous);
			toastFailure(m.theme_change_failed(), caught);
		}
	}

	const uid = $props.id();
</script>

<Sidebar.Provider>
	<!-- The first thing Tab reaches: past the sidebar, which is the same on every page, to the page
		itself (WCAG 2.4.1). Hidden until it has focus. -->
	<Button
		href="#{uid}-main"
		class="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-2 focus-visible:left-2 focus-visible:z-overlay"
	>
		{m.skip_to_content()}
	</Button>
	<Sidebar.Root>
		<Sidebar.Header>
			<Sidebar.Menu>
				<Sidebar.MenuItem>
					<WorkspaceSwitcher
						workspaces={workspaces.list}
						canCreate={workspaces.canCreate}
						leave={workspaces.leave}
					/>
				</Sidebar.MenuItem>
			</Sidebar.Menu>
		</Sidebar.Header>

		<Sidebar.Content>
			<Sidebar.Group>
				<Sidebar.GroupContent>
					<nav aria-label={m.nav_main()}>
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
									<span class="sr-only">{m.account_menu()}</span>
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
							<DropdownMenu.Item>
								{#snippet child({ props })}
									<a href={resolve('/(app)/account')} {...props}>
										<UserIcon />
										{m.nav_account()}
									</a>
								{/snippet}
							</DropdownMenu.Item>
							<DropdownMenu.Separator />
							<DropdownMenu.Group>
								<DropdownMenu.GroupHeading>{m.theme_heading()}</DropdownMenu.GroupHeading>
								<DropdownMenu.RadioGroup
									value={theme}
									onValueChange={(value: string) => chooseTheme(parseTheme(value))}
								>
									{#each themeOptions as option (option.value)}
										<DropdownMenu.RadioItem value={option.value} closeOnSelect={false}>
											<option.icon />
											{option.label}
										</DropdownMenu.RadioItem>
									{/each}
								</DropdownMenu.RadioGroup>
							</DropdownMenu.Group>
							<DropdownMenu.Separator />
							<!-- Shown once messages/ has a second language. Choosing one saves it in a cookie and
								reloads the page in that language. -->
							{#if locales.length > 1}
								<DropdownMenu.Group>
									<DropdownMenu.GroupHeading>{m.language_heading()}</DropdownMenu.GroupHeading>
									<DropdownMenu.RadioGroup
										value={getLocale()}
										onValueChange={(value: string) => setLocale(value as Locale)}
									>
										{#each locales as locale (locale)}
											<DropdownMenu.RadioItem value={locale} lang={locale}>
												{languageName(locale)}
											</DropdownMenu.RadioItem>
										{/each}
									</DropdownMenu.RadioGroup>
								</DropdownMenu.Group>
								<DropdownMenu.Separator />
							{/if}
							<DropdownMenu.Item onSelect={() => void signOutOfApp()}>
								<LogOutIcon />
								{m.sign_out()}
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				</Sidebar.MenuItem>
			</Sidebar.Menu>
		</Sidebar.Footer>
	</Sidebar.Root>

	<!-- tabindex="-1", so the skip link can move focus here. -->
	<Sidebar.Inset id="{uid}-main" tabindex={-1} class="outline-none">
		<header class="flex items-center gap-2 border-b border-border p-2">
			<Sidebar.Trigger />
			{#if navigating.to}
				<!-- The current page stays on screen until the next one has loaded its data. -->
				<Spinner class="text-muted-foreground" aria-label={m.loading()} />
			{/if}
		</header>
		<!-- Sidebar.Inset is the page's <main>. The page inside is a Page, which sets its own width. -->
		{@render children()}
	</Sidebar.Inset>
</Sidebar.Provider>

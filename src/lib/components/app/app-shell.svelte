<script module lang="ts">
	import type { LucideIcon } from '@lucide/svelte';

	/** A link in the shell's sidebar or account menu. Every href comes from resolve(). */
	export type ShellLink = { href: string; label: string; icon: LucideIcon };
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import ChevronsUpDownIcon from '@lucide/svelte/icons/chevrons-up-down';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import UserIcon from '@lucide/svelte/icons/user';
	import MonitorIcon from '@lucide/svelte/icons/monitor';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import SunIcon from '@lucide/svelte/icons/sun';
	import { resolve } from '$app/paths';
	import { navigating, page } from '$app/state';
	import { signOut } from '#lib/auth.remote.ts';
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { toastFailure } from '#lib/toast-failure.ts';
	import { getLocale, locales, setLocale, type Locale } from '#lib/paraglide/runtime.js';
	import { parseTheme, showTheme, type Theme } from '#lib/theme.ts';
	import { getTheme, setTheme } from '#lib/theme.remote.ts';
	import { leaveApp } from '#lib/unsaved-changes.svelte.ts';

	// The frame every signed-in page sits in: a sidebar with where the visitor is, that place's
	// links and the account menu, and the page beside it. Each part of the app fills it in:
	// workspace-shell.svelte for a workspace's pages, admin-console-shell.svelte for the admin
	// console. A sidebar only ever leads to its own part's pages.

	let {
		user,
		theme,
		header,
		nav,
		exits = [],
		accountLinks = [],
		children
	}: {
		user: { name: string; email: string };
		/** The visitor's theme, from getTheme() in src/lib/theme.remote.ts. */
		theme: Theme;
		/** The top of the sidebar, which says where the visitor is. */
		header: Snippet;
		/** The pages of this part of the app, and what screen readers call the list. */
		nav: { label: string; links: ShellLink[] };
		/** Ways out to another part of the app, at the foot of the sidebar's links. */
		exits?: ShellLink[];
		/** More places in the account menu, after Account. */
		accountLinks?: ShellLink[];
		children: Snippet;
	} = $props();

	/** Marks the link to the page being shown, for screen readers. */
	const currentPage = (href: string) => (page.url.pathname === href ? 'page' : undefined);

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
</script>

<Sidebar.Provider>
	<Sidebar.Root>
		<Sidebar.Header>
			<Sidebar.Menu>
				<Sidebar.MenuItem>{@render header()}</Sidebar.MenuItem>
			</Sidebar.Menu>
		</Sidebar.Header>

		<Sidebar.Content>
			<Sidebar.Group>
				<Sidebar.GroupContent>
					<nav aria-label={nav.label}>
						<Sidebar.Menu>
							{#each nav.links as link (link.href)}
								<Sidebar.MenuItem>
									<Sidebar.MenuButton isActive={page.url.pathname === link.href}>
										{#snippet child({ props })}
											<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- every ShellLink's href comes from resolve() -->
											<a href={link.href} aria-current={currentPage(link.href)} {...props}>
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
			{#if exits.length}
				<Sidebar.Group class="mt-auto">
					<Sidebar.GroupContent>
						<Sidebar.Menu>
							{#each exits as exit (exit.href)}
								<Sidebar.MenuItem>
									<Sidebar.MenuButton>
										{#snippet child({ props })}
											<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- every ShellLink's href comes from resolve() -->
											<a href={exit.href} {...props}>
												<exit.icon />
												<span>{exit.label}</span>
											</a>
										{/snippet}
									</Sidebar.MenuButton>
								</Sidebar.MenuItem>
							{/each}
						</Sidebar.Menu>
					</Sidebar.GroupContent>
				</Sidebar.Group>
			{/if}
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
							{#each accountLinks as link (link.href)}
								<DropdownMenu.Item>
									{#snippet child({ props })}
										<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- every ShellLink's href comes from resolve() -->
										<a href={link.href} {...props}>
											<link.icon />
											{link.label}
										</a>
									{/snippet}
								</DropdownMenu.Item>
							{/each}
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

	<Sidebar.Inset>
		<header class="flex items-center gap-2 border-b border-border p-2">
			<Sidebar.Trigger />
			{#if navigating.to}
				<!-- The current page stays on screen until the next one has loaded its data. -->
				<Spinner class="text-muted-foreground" aria-label={m.loading()} />
			{/if}
		</header>
		<!-- Sidebar.Inset is the page's <main>, so this is a plain container. -->
		<div class="mx-auto grid w-full max-w-2xl content-start gap-stack p-gutter">
			{@render children()}
		</div>
	</Sidebar.Inset>
</Sidebar.Provider>

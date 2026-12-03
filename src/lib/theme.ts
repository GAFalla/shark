import * as v from 'valibot';

// Light, dark, or whatever the operating system prefers. The choice lives in a cookie, so the
// server renders the page in the right theme and nothing flashes while it loads.
//
// The server puts `light` or `dark` on <html> (see src/hooks.server.ts). With neither class,
// src/routes/layout.css follows the operating system.

export const themes = ['light', 'dark', 'system'] as const;
export type Theme = (typeof themes)[number];

export const themeSchema = v.picklist(themes);

export const THEME_COOKIE = 'theme';

/** The theme a cookie asks for. Anything unexpected means "follow the operating system". */
export function parseTheme(value: string | undefined): Theme {
	return value === 'light' || value === 'dark' ? value : 'system';
}

/** The class that goes on <html> for a theme. */
export function themeClass(theme: Theme) {
	return theme === 'system' ? '' : theme;
}

/** Switches the page that is open now. Call it in the browser only. */
export function showTheme(theme: Theme) {
	const { classList } = document.documentElement;
	classList.toggle('light', theme === 'light');
	classList.toggle('dark', theme === 'dark');
}

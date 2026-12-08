import { command, getRequestEvent, query } from '$app/server';
import { anonymous } from '#lib/server/access.ts';
import { themeSchema } from '#lib/theme.schema.ts';
import { parseTheme, THEME_COOKIE } from '#lib/theme.ts';

// The theme is a setting of the browser, not of the account, so anyone may read and change it.

export const getTheme = query(
	anonymous(() => parseTheme(getRequestEvent().cookies.get(THEME_COOKIE)))
);

export const setTheme = command(
	themeSchema,
	anonymous((theme) => {
		const { cookies } = getRequestEvent();
		if (theme === 'system') {
			cookies.delete(THEME_COOKIE, { path: '/' });
		} else {
			cookies.set(THEME_COOKIE, theme, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
		}
		getTheme().set(theme);
	})
);

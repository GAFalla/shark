import type { Preview } from '@storybook/sveltekit';
import { configure } from 'storybook/test';
import '../src/routes/layout.css';
import './preview.css';

/** Set by the Vitest projects in vite.config.ts, which run every story in each theme. */
declare const __STORY_THEME__: 'light' | 'dark' | undefined;

// How long `waitFor` and `findBy…` wait in a story's play function. Dialogs fade in and toasts
// slide in, and with every story running in both themes at once the default second is sometimes
// not enough, which fails a story that has nothing wrong with it.
configure({ asyncUtilTimeout: 5000 });

const preview: Preview = {
	parameters: {
		controls: {
			matchers: {
				color: /(background|color)$/i,
				date: /Date$/i
			}
		},

		a11y: {
			// 'todo' - show a11y violations in the test UI only
			// 'error' - fail CI on a11y violations
			// 'off' - skip a11y checks entirely
			test: 'error'
		}
	},

	// A toolbar switch between the themes, as src/lib/theme.ts sets them in the app.
	globalTypes: {
		theme: {
			description: 'Theme',
			toolbar: {
				icon: 'mirror',
				items: [
					{ value: 'light', title: 'Light' },
					{ value: 'dark', title: 'Dark' }
				],
				dynamicTitle: true
			}
		}
	},
	initialGlobals: {
		theme: typeof __STORY_THEME__ === 'undefined' ? 'light' : __STORY_THEME__
	},
	decorators: [
		(story, { globals }) => {
			const dark = globals.theme === 'dark';
			document.documentElement.classList.toggle('dark', dark);
			document.documentElement.classList.toggle('light', !dark);
			return story();
		}
	]
};

export default preview;

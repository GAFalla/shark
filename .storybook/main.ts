import type { StorybookConfig } from '@storybook/sveltekit';
import { remoteFunctions } from './remote-functions.ts';

const config: StorybookConfig = {
	stories: ['../src/**/*.mdx', '../src/**/*.stories.@(js|ts|svelte)'],
	addons: ['@storybook/addon-vitest', '@storybook/addon-a11y', '@storybook/addon-docs'],
	framework: '@storybook/sveltekit',
	viteFinal: (config) => ({ ...config, plugins: [remoteFunctions(), ...(config.plugins ?? [])] })
};
export default config;

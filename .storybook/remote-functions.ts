import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { Plugin } from 'vite';

const prefix = '\0storybook-remote:';
const remoteFile = /\.remote\.ts$/;

/** Where SvelteKit keeps the browser's half of each kind of remote function. */
const client = path.join(
	path.dirname(createRequire(import.meta.url).resolve('@sveltejs/kit/package.json')),
	'src/runtime/client/remote-functions/index.js'
);

/**
 * Lets `pnpm build-storybook` build stories whose components import remote functions.
 *
 * In the browser, SvelteKit replaces a `*.remote.ts` file with a stand-in for each function that
 * calls the server. To know which functions there are, it uses the server's build, which Storybook
 * does not have, so it finds none and the build fails. This makes the same stand-ins from the
 * file's text. Each export has the form `export const name = form(…)`, which `pnpm lint` enforces.
 *
 * A built Storybook has no server, so calling one fails, as it does when the app is offline. The
 * server's code is never part of the build: only the names and kinds are taken from the file.
 */
export function remoteFunctions(): Plugin {
	return {
		name: 'storybook-remote-functions',
		enforce: 'pre',
		apply: 'build',

		// Switches in SvelteKit's browser code, which it sets in a step of its build that Storybook's
		// does not have. These are the values it uses in development.
		config: () => ({
			define: {
				__SVELTEKIT_HAS_SERVER_LOAD__: 'true',
				__SVELTEKIT_HAS_UNIVERSAL_LOAD__: 'true',
				__SVELTEKIT_HAS_REROUTE__: 'true',
				__SVELTEKIT_PAYLOAD__: '{}'
			}
		}),

		// Under another name, because SvelteKit's own plugin would empty a file called *.remote.ts.
		resolveId: {
			filter: { id: remoteFile },
			async handler(source, importer, options) {
				const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
				return resolved && prefix + resolved.id.replace(remoteFile, '');
			}
		},

		load: {
			filter: { id: new RegExp(`^${prefix}`) },
			async handler(id) {
				const file = `${id.slice(prefix.length)}.remote.ts`;
				const text = await readFile(file, 'utf8');
				const name = path.basename(file);

				const functions = [...text.matchAll(/^export const (\w+) = ([\w.]+)\(/gm)];
				if (functions.length !== [...text.matchAll(/^export /gm)].length) {
					this.error(
						`${name} has an export that is not \`export const name = query|form|command(…)\``
					);
				}
				return [
					`import * as remote from ${JSON.stringify(client)};`,
					...functions.map(
						([, exported, kind]) =>
							// `query.live` is called `query_live` there.
							`export const ${exported} = remote.${kind?.replace('.', '_')}('storybook/${name}/${exported}');`
					)
				].join('\n');
			}
		}
	};
}

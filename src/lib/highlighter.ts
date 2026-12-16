import {
	createHighlighterCore,
	type GrammarState,
	type HighlighterCore,
	type ThemedToken
} from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';

// Add the languages you need. Each one loads the first time it is used.
const languages = {
	bash: () => import('shiki/langs/shellscript.mjs'),
	css: () => import('shiki/langs/css.mjs'),
	diff: () => import('shiki/langs/diff.mjs'),
	html: () => import('shiki/langs/html.mjs'),
	javascript: () => import('shiki/langs/javascript.mjs'),
	json: () => import('shiki/langs/json.mjs'),
	jsx: () => import('shiki/langs/jsx.mjs'),
	markdown: () => import('shiki/langs/markdown.mjs'),
	python: () => import('shiki/langs/python.mjs'),
	sql: () => import('shiki/langs/sql.mjs'),
	svelte: () => import('shiki/langs/svelte.mjs'),
	tsx: () => import('shiki/langs/tsx.mjs'),
	typescript: () => import('shiki/langs/typescript.mjs'),
	yaml: () => import('shiki/langs/yaml.mjs')
};

const aliases: Record<string, keyof typeof languages> = {
	js: 'javascript',
	md: 'markdown',
	py: 'python',
	sh: 'bash',
	shell: 'bash',
	shellscript: 'bash',
	ts: 'typescript',
	yml: 'yaml',
	zsh: 'bash'
};

let highlighter: Promise<HighlighterCore> | undefined;

function getHighlighter() {
	highlighter ??= createHighlighterCore({
		themes: [
			import('shiki/themes/github-light-high-contrast.mjs'),
			import('shiki/themes/github-dark-high-contrast.mjs')
		],
		langs: [],
		engine: createJavaScriptRegexEngine({ forgiving: true })
	}).catch((error: unknown) => {
		// Try again next time, rather than keep a failure such as a dropped connection.
		highlighter = undefined;
		throw error;
	});

	return highlighter;
}

function getLanguage(language: string) {
	const name = language.toLowerCase();

	if (name === 'ansi') {
		return name;
	}

	if (name in languages) {
		return name as keyof typeof languages;
	}

	return aliases[name] ?? null;
}

// One highlighted token. Render it as a `<span>` with this style and class.
export type HighlightedToken = {
	content: string;
	style?: string;
	class?: string;
};

// A line of plain text, or the highlighted tokens of a line.
export type HighlightedLine = string | HighlightedToken[];

// The GitHub high-contrast themes, with the few colours that fall short of 4.5:1 against the
// block's backgrounds (the page, a card, and the tints of highlighted, added and removed lines)
// made darker in the light theme and lighter in the dark one. Check a new theme or colour the
// same way: the stories' accessibility checks only see the colours their samples use.
const themes = { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' } as const;

const colorReplacements = {
	[themes.light]: {
		'#66707b': '#59636e', // comments, and ANSI white
		'#1b7c83': '#176f75', // ANSI cyan
		'#1168e3': '#0f5ec9', // ANSI bright blue
		'#844ae7': '#7a42dd', // ANSI bright magenta
		'#3192aa': '#1a6f80', // ANSI bright cyan
		'#88929d': '#5c6670' // ANSI bright white
	},
	[themes.dark]: {
		'#7a828e': '#8b949e' // ANSI black
	}
};

// ANSI "dim" text comes back in a colour with transparency, which cannot be read against every
// background. It is shown in the colour for secondary text instead.
const translucent = /^#(?:[\da-f]{4}|[\da-f]{8})$/i;
const colorProperties = ['--shiki-light', '--shiki-dark'];

function toHighlightedLine(tokens: ThemedToken[]): HighlightedToken[] {
	return tokens.map((token) => {
		const style = Object.entries(token.htmlStyle ?? {});
		const dim = style.some(
			([property, value]) => colorProperties.includes(property) && translucent.test(value)
		);

		return {
			content: token.content,
			style: style
				.filter(([property]) => !dim || !colorProperties.includes(property))
				.map(([property, value]) => `${property}:${value}`)
				.join(';'),
			class: dim ? 'text-muted-foreground' : 'text-(--shiki-light) dark:text-(--shiki-dark)'
		};
	});
}

export type Highlighter = NonNullable<Awaited<ReturnType<typeof loadHighlighter>>>;

// Loads a language and returns a highlighter for it, or null for a language
// that is not listed.
export async function loadHighlighter(language: string) {
	const lang = getLanguage(language);

	if (!lang) {
		return null;
	}

	const shiki = await getHighlighter();

	if (lang !== 'ansi' && !shiki.getLoadedLanguages().includes(lang)) {
		await shiki.loadLanguage(languages[lang]);
	}

	return {
		// Returns the tokens of each line, and the grammar state after the last
		// line. Pass that state back to continue where the code left off.
		highlight(code: string, state?: GrammarState) {
			const tokenize = (text: string) =>
				shiki.codeToTokens(text, {
					lang,
					themes,
					colorReplacements,
					defaultColor: false,
					grammarState: state
				}).tokens;

			// ANSI has no grammar state, so each line is tokenized on its own and
			// gets the same colors whether it arrives in one piece or streams.
			const tokens =
				lang === 'ansi' ? code.split('\n').flatMap((line) => tokenize(line)) : tokenize(code);

			return {
				lines: tokens.map((line) => toHighlightedLine(line)),
				state: shiki.getLastGrammarState(tokens)
			};
		}
	};
}

// Returns the tokens of each line, or null for a language that is not listed.
export async function highlightCode(code: string, language: string) {
	const highlighter = await loadHighlighter(language);

	return highlighter ? highlighter.highlight(code).lines : null;
}

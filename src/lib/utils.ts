import { createCn } from 'cn/config';

/**
 * Merges class names, letting later classes override earlier conflicting ones.
 *
 * The role tokens defined in src/routes/layout.css are registered here so the merge knows
 * what kind of class each one is. Without this, `text-body` would be mistaken for a colour
 * and dropped next to `text-destructive`. Keep this list in step with layout.css.
 */
export const cn = createCn({
	extend: {
		classGroups: {
			'font-size': [{ text: ['display', 'heading', 'subheading', 'body', 'caption'] }],
			shadow: [{ shadow: ['raised', 'overlay', 'modal'] }],
			z: [{ z: ['raised', 'sticky', 'overlay', 'toast'] }],
			duration: [{ duration: ['fast', 'base', 'slow'] }],
			ease: [{ ease: ['standard'] }]
		},
		theme: {
			spacing: ['field', 'stack', 'gutter', 'section']
		}
	}
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChild<T> = T extends { child?: any } ? Omit<T, 'child'> : T;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChildren<T> = T extends { children?: any } ? Omit<T, 'children'> : T;
export type WithoutChildrenOrChild<T> = WithoutChildren<WithoutChild<T>>;
export type WithElementRef<T, U extends HTMLElement = HTMLElement> = T & { ref?: U | null };

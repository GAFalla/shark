import { SvelteSet } from 'svelte/reactivity';
import { afterNavigate, beforeNavigate, goto, type NavigationTarget } from '$app/navigation';

// Keeps what people type from being lost, or from looking saved when it is not.
//
// A remote form keeps what was typed in memory for as long as the tab has the app loaded, so
// moving around inside the app loses nothing. Forms come in two kinds, and formValidation
// (src/lib/form-validation.svelte.ts) registers each with `trackUnsaved`:
//
// - A draft (the default), for something new such as a note: it waits for them while they move
//   around the app. Only closing the tab, reloading or leaving the app would lose it, and then the
//   browser asks first, in words no page can change. So does an edit.
// - An edit, of something already saved such as their name: kept in memory, it would look saved
//   when they came back. So leaving the page asks first, in UnsavedChangesDialog (shown by the
//   root layout, which calls `guardUnsavedChanges()`), and leaving undoes the edit.
//
// Forms register only in the browser (attachments never run on the server), so this module-level
// set is never shared between requests.

type Tracked = {
	/** Whether it holds changes not sent. */
	unsaved(): boolean;
	/** For an edit: puts back what is saved. */
	undo?: () => void;
};

const forms = new SvelteSet<Tracked>();

/** Registers a form. Returns a function that removes it. */
export function trackUnsaved(form: Tracked) {
	forms.add(form);
	return () => {
		forms.delete(form);
	};
}

const unsaved = () => [...forms].filter((form) => form.unsaved());

/** Set while they go on after saying they will leave, so nothing asks again. */
let leaving = false;

/**
 * Loads another page of the app afresh, without asking about anything unsaved: everything kept
 * in memory goes. Signing out uses it, so the next person on the tab finds nothing typed.
 */
export function leaveApp(url: string) {
	leaving = true;
	location.assign(url);
}

/** A route of the signed-in app, as opposed to a public page such as sign-in. */
const signedIn = (target: NavigationTarget | null) =>
	/^\/\((app|staff)\)/.test(target?.route.id ?? '');
const isPublic = (target: NavigationTarget | null) => /^\/\(public\)/.test(target?.route.id ?? '');

class UnsavedChangesGuard {
	/** Where they were going, while the dialog asks whether to go. */
	#go = $state<(() => unknown) | null>(null);

	constructor() {
		beforeNavigate((navigation) => {
			if (leaving) return;

			// From the signed-in app to a public page, the person may be about to change: they signed
			// out, deleted their account, or their session ended. Load it afresh, so whoever uses the
			// tab next finds nothing from before: nothing typed, and none of the data the app had loaded.
			if (!navigation.willUnload && signedIn(navigation.from) && isPublic(navigation.to)) {
				navigation.cancel();
				if (navigation.to) leaveApp(navigation.to.url.href);
				return;
			}

			const changed = unsaved();
			if (changed.length === 0) return;

			// Leaving the app loses drafts and edits alike: cancelling it makes the browser ask.
			if (navigation.type === 'leave') {
				navigation.cancel();
				return;
			}
			// A link out of the app: SvelteKit will not ask again as the page unloads, so go there
			// plainly instead, and the browser asks as above.
			if (navigation.willUnload) {
				navigation.cancel();
				const to = navigation.to?.url;
				if (to) setTimeout(() => location.assign(to));
				return;
			}
			// Drafts wait in memory while they go elsewhere in the app.
			if (!changed.some((form) => form.undo)) return;

			navigation.cancel();
			if (navigation.to === null) return;
			const to = navigation.to.url;
			if (navigation.type === 'popstate') {
				const { delta } = navigation;
				this.#go = () => history.go(delta);
			} else {
				// eslint-disable-next-line svelte/no-navigation-without-resolve -- the address SvelteKit was already going to
				this.#go = () => goto(to);
			}
		});
		afterNavigate(() => {
			leaving = false;
		});
	}

	/** Whether the dialog is asking. Setting it to false means they stay. */
	get asking() {
		return this.#go !== null;
	}

	set asking(asking: boolean) {
		if (!asking) this.#go = null;
	}

	/** They leave anyway: undo the edits, so nothing looks saved that is not, and go. */
	leave = () => {
		for (const form of unsaved()) form.undo?.();
		const go = this.#go;
		this.#go = null;
		leaving = true;
		void go?.();
	};
}

/** Guards every navigation of the app. Call once, while the root layout initialises. */
export function guardUnsavedChanges() {
	return new UnsavedChangesGuard();
}

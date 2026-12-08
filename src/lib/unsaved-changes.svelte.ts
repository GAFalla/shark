import { SvelteSet } from 'svelte/reactivity';
import { afterNavigate, beforeNavigate, goto } from '$app/navigation';

// Asks before someone leaves a page holding a form with changes they have not sent.
//
// formValidation (src/lib/form-validation.svelte.ts) registers each form with `trackUnsaved`,
// unless the form opts out. The root layout calls `guardUnsavedChanges()` once and shows
// UnsavedChangesDialog while it asks. Following a link, going back and anything else inside the
// app asks with that dialog; closing the tab, reloading or leaving the app gets the browser's
// own question, whose wording no page can change.
//
// Forms register only in the browser (attachments never run on the server), so this module-level
// set is never shared between requests.
const forms = new SvelteSet<() => boolean>();

/** Registers a form's "has it changes not yet sent?" check. Returns a function that removes it. */
export function trackUnsaved(isUnsaved: () => boolean) {
	forms.add(isUnsaved);
	return () => {
		forms.delete(isUnsaved);
	};
}

function anyUnsaved() {
	return [...forms].some((isUnsaved) => isUnsaved());
}

class UnsavedChangesGuard {
	/** Where they were going, while the dialog asks whether to go. */
	#go = $state<(() => unknown) | null>(null);
	/** Set while they go on after saying they will leave, so the guard lets it through. */
	#leaving = false;

	constructor() {
		beforeNavigate((navigation) => {
			if (this.#leaving || !anyUnsaved()) return;
			navigation.cancel();
			// Leaving the app: cancelling it is what makes the browser ask.
			if (navigation.type === 'leave' || navigation.to === null) return;

			const to = navigation.to.url;
			if (navigation.type === 'popstate') {
				const { delta } = navigation;
				this.#go = () => history.go(delta);
			} else if (navigation.willUnload) {
				this.#go = () => location.assign(to);
			} else {
				// eslint-disable-next-line svelte/no-navigation-without-resolve -- the address SvelteKit was already going to
				this.#go = () => goto(to);
			}
		});
		afterNavigate(() => {
			this.#leaving = false;
		});
	}

	/** Whether the dialog is asking. Setting it to false means they stay. */
	get asking() {
		return this.#go !== null;
	}

	set asking(asking: boolean) {
		if (!asking) this.#go = null;
	}

	/** They leave anyway: go where they were going. */
	leave = () => {
		const go = this.#go;
		this.#go = null;
		this.#leaving = true;
		void go?.();
	};
}

/** Guards every navigation of the app. Call once, while the root layout initialises. */
export function guardUnsavedChanges() {
	return new UnsavedChangesGuard();
}

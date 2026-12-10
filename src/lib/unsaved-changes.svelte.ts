import { SvelteSet } from 'svelte/reactivity';
import { beforeNavigate, type NavigationTarget } from '$app/navigation';

// Keeps what people type from being lost without their knowing, or from looking saved when it is
// not. formValidation (src/lib/form-validation.svelte.ts) registers every form with
// `trackUnsaved`, and tells which kind it is from where the form is:
//
// - On a page, a draft of something new such as a note: it waits for them while they move around
//   the app, so nothing asks.
// - In a dialog: closing the dialog forgets it.
//
// A form that changes something saved is always in a dialog: kept on a page, it would look saved
// when they came back (src/validation-rules.db.spec.ts, "where forms live").
//
// Closing the tab, reloading or leaving the app would lose any of them, and then the browser asks
// first, in words no page can change. Changing workspace would carry drafts into the wrong one, so
// it asks too (`discardingUnsaved`, in UnsavedChangesDialog, shown by the root layout, which calls
// `guardUnsavedChanges()`), and going on forgets them.
//
// Only the signed-in app asks. The public pages (sign-in, sign-up and the like) hold a few words
// quick to type again, and their links lead to each other.
//
// Forms register only in the browser (attachments never run on the server), so this module-level
// set is never shared between requests.

type Tracked = {
	kind: 'draft' | 'dialog';
	/** Whether it holds changes not saved. */
	unsaved(): boolean;
	/** Puts it back to how it opened. */
	discard(): void;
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
/** What would be carried along by mistake: a dialog's form goes when its dialog closes. */
const onPages = () => unsaved().filter((form) => form.kind !== 'dialog');

/** Set once the app is being left on purpose, so the browser does not ask as it goes. */
let leaving = false;

/**
 * Loads another page of the app afresh, without asking about anything unsaved: everything kept
 * in memory goes. Signing out uses it, so the next person on the tab finds nothing from before.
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
	/** What the dialog is asking about: what to do if they go on, and if they stay. */
	#question = $state<{ goOn: string; leave: () => void; stay: () => void } | null>(null);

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

			if (!signedIn(navigation.from) || unsaved().length === 0) return;

			// Closing the tab, reloading or leaving the app: cancelling it makes the browser ask.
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
			}
			// Elsewhere in the app nothing asks: drafts wait in memory, and a dialog goes with its page.
		});
	}

	/** What the button that goes on says, such as "Discard and switch". */
	get goOn() {
		return this.#question?.goOn ?? '';
	}

	/** Whether the dialog is asking. Setting it to false means they stay. */
	get asking() {
		return this.#question !== null;
	}

	set asking(asking: boolean) {
		if (asking) return;
		const question = this.#question;
		this.#question = null;
		question?.stay();
	}

	/** They go on anyway. */
	leave = () => {
		const question = this.#question;
		this.#question = null;
		question?.leave();
	};

	/** Asks whether to go on and lose the drafts on pages. Answers at once if there are none. */
	discarding(goOn: string) {
		if (onPages().length === 0) return Promise.resolve(true);
		return new Promise<boolean>((resolve) => {
			this.#question = {
				goOn,
				leave: () => {
					for (const form of onPages()) form.discard();
					resolve(true);
				},
				stay: () => resolve(false)
			};
		});
	}
}

let guard: UnsavedChangesGuard | undefined;

/** Guards every navigation of the app. Call once, while the root layout initialises. */
export function guardUnsavedChanges() {
	guard = new UnsavedChangesGuard();
	return guard;
}

/**
 * Before something that changes what the pages are about, such as switching workspace: asks
 * whether to lose what is typed and not saved, and forgets it if so. False means they stay.
 * `goOn` is what the button that goes on says, naming what they were doing: "Discard and switch".
 */
export function discardingUnsaved(goOn: string) {
	return guard?.discarding(goOn) ?? Promise.resolve(true);
}

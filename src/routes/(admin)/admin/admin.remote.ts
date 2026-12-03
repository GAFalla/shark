import { query } from '$app/server';
import { admin } from '#lib/server/access.ts';
import * as notes from '#lib/server/notes/index.ts';

// Remote functions in the (admin) route group may only use the `admin` wrapper.

export const getAllNotes = query(admin((adminActor) => notes.listAllNotes(adminActor)));

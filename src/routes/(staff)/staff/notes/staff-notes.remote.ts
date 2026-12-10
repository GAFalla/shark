import { query } from '$app/server';
import { staff } from '#lib/server/access.ts';
import { notes } from '#lib/server/notes/index.ts';

// Remote functions in the (staff) route group may only use the `staff` wrapper.

export const getAllNotes = query(staff((staffActor) => notes.listAllNotes(staffActor)));

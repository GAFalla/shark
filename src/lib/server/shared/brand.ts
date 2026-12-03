declare const brand: unique symbol;

/**
 * A type that is a `T` underneath but cannot be mixed up with another `T`: a `NoteId` is a
 * string, yet a plain string or a `UserId` is not accepted where a `NoteId` is expected. Values
 * get a brand only from the function that checks them, such as `noteId()`.
 */
export type Brand<T, Name extends string> = T & { readonly [brand]: Name };

import { v7 } from 'uuid';
import type { IdGenerator } from '#lib/server/shared/ids.ts';

/** The app's id generator: UUID version 7. Better Auth uses it for its own tables too. */
export const newUuid: IdGenerator = () => v7();

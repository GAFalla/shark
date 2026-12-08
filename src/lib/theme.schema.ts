import * as v from 'valibot';
import { themes } from './theme.ts';

// Shared by the server handlers in theme.remote.ts and the menu that calls them.

export const themeSchema = v.picklist(themes);

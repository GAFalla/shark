import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import { DATABASE_URL } from '$app/env/private';

if (!DATABASE_URL) throw new Error('DATABASE_URL is not set');

const client = postgres(DATABASE_URL);

export const db = drizzle(client, { schema });

// The Node server stops taking requests when the host asks it to stop (SIGTERM), then announces
// this event. Open database connections would otherwise keep the process alive until the host
// gives up and kills it.
process.on('sveltekit:shutdown', () => void client.end({ timeout: 5 }));

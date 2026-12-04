/** The time now. A port, so tests can fix it: `index.ts` passes `systemClock`. */
export type Clock = () => Date;

export const systemClock: Clock = () => new Date();

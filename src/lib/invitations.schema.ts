import * as v from 'valibot';

// Shared by the server handlers in invitations.remote.ts and the forms that call them.

export const invitationIdSchema = v.pipe(v.string(), v.uuid());

export const answerInvitationSchema = v.object({ id: invitationIdSchema });

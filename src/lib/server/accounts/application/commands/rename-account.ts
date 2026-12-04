import type { Actor } from '#lib/server/shared/actor.ts';
import { personName } from '../../domain/account.ts';
import type { AccountRepository } from '../ports/account-repository.ts';

/** Changes the actor's name, as everyone in their workspaces sees it from now on. */
export function makeRenameAccount({
	accountRepository
}: {
	accountRepository: Pick<AccountRepository, 'rename'>;
}) {
	return async (actor: Actor, input: { name: string }) => {
		await accountRepository.rename(actor.id, personName(input.name));
	};
}

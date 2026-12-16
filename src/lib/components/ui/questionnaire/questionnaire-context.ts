import { createContext } from 'svelte';

/** What a question tells the parts inside it: its error says whether it can be skipped. */
export type QuestionnaireItemContext = { readonly required: boolean };

export const [getQuestionnaireItemContext, setQuestionnaireItemContext] =
	createContext<QuestionnaireItemContext>();

import { LIST_STATE } from '@/constants/listState';

export const ERROR_TITLE = 'The reel snapped';
export const ERROR_DESCRIPTION = 'We couldn’t reach TVmaze. Check your connection and try again.';

// idle: no term in the URL yet, the start screen; nothing is requested.
export const SEARCH_STATE = { idle: 'idle', ...LIST_STATE } as const;

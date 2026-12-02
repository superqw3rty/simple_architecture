import type { SEARCH_STATE } from './constants';

export type SearchState = (typeof SEARCH_STATE)[keyof typeof SEARCH_STATE];

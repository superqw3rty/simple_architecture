import type { LIST_STATE } from '@/constants/listState';

// What a screen with a loaded list shows under its heading: the skeleton, a failure, an empty
// result or the list itself. One value, not flags: the states never happen together (D-79).
// The values live in LIST_STATE (D-84), the type follows them.
export type ListState = (typeof LIST_STATE)[keyof typeof LIST_STATE];

// The states of a screen with a loaded list (D-79, D-81). Compare with these, not with string
// literals: a renamed state then breaks the build instead of silently never matching.
export const LIST_STATE = {
  loading: 'loading',
  error: 'error',
  empty: 'empty',
  list: 'list',
} as const;

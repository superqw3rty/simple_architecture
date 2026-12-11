// Why the star did not switch: the list is full (the user can free a slot), the user is no longer
// signed in (signing in again helps, retrying does not), or anything else.
export const TOGGLE_FAVORITE_ERROR = {
  limit: 'limit',
  signedOut: 'signedOut',
  failed: 'failed',
} as const;

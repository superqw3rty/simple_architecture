import type { TOGGLE_FAVORITE_ERROR } from './constants';

export type ToggleFavoriteError =
  (typeof TOGGLE_FAVORITE_ERROR)[keyof typeof TOGGLE_FAVORITE_ERROR];

// The contract the presenter asked for (boundaries.md, D-86): no HTTP status, no server type.
// isFavorite: the star after the call — switched on success, as it was on failure.
// error: why the star did not switch; null when it did.
export interface ToggleFavoriteResult {
  isFavorite: boolean;
  error: ToggleFavoriteError | null;
}

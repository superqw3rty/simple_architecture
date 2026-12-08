// Domain errors say what happened, not which HTTP status to send:
// routes/utils/handleError turns them into responses, so lower layers never import Hono.

// The thing asked for does not exist (TVmaze answered 404).
export class NotFoundError extends Error {
  override name = 'NotFoundError';
}

// TVmaze is unreachable, too slow, failed or sent no JSON.
export class UpstreamError extends Error {
  override name = 'UpstreamError';
}

// A memory guard said no: e.g. the browser already keeps the most favorites allowed.
export class LimitError extends Error {
  override name = 'LimitError';
}

// The input is not what the contract says: a bad email, no refresh token in the body.
export class ValidationError extends Error {
  override name = 'ValidationError';
}

// No valid token: signed out, expired, revoked or forged.
export class UnauthorizedError extends Error {
  override name = 'UnauthorizedError';
}

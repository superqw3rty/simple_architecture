/** Any failed HTTP exchange. `status` is 0 when the request never reached the server. */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status = 0, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ApiError';
    this.status = status;
  }
}

export const isAbortError = (error: unknown): boolean =>
  error instanceof DOMException && error.name === 'AbortError';

/** A 401 from any request means the user has to sign in. */
export const isUnauthorizedError = (error: unknown): boolean =>
  error instanceof ApiError && error.status === 401;

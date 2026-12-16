export interface LoginSearch {
  redirect?: string;
}

const INTERNAL_PATH = /^\/(?![/\\])/;

export function parseLoginSearch(search: Record<string, unknown>): LoginSearch {
  const { redirect } = search;
  const isInternal = typeof redirect === 'string' && INTERNAL_PATH.test(redirect);

  return { redirect: isInternal ? redirect : undefined };
}

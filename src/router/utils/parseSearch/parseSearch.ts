// Search parameters of the search page: `/#/?q=murder&genre=Comedy&page=2`.
// A missing value means the default: no search, all genres, the first page.
export interface ShowsSearch {
  // The search term after debounce, trimmed; never an empty string.
  q?: string;
  // A genre name as the server returns it; never an empty string.
  genre?: string;
  // 1-based; only 2 and above: page 1 is the default and stays out of the URL.
  page?: number;
}

// The router decodes ?q=24 as the number 24 and ?q=true as a boolean. String() gives back
// the exact text: only canonical forms are converted (searchSerialization.ts).
const toText = (value: unknown): string | undefined => {
  if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') {
    return undefined;
  }
  const text = String(value).trim();
  return text === '' ? undefined : text;
};

const toPage = (value: unknown): number | undefined => {
  const page = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return typeof page === 'number' && Number.isInteger(page) && page >= 2 ? page : undefined;
};

// validateSearch of the '/' route: turns whatever is in the address bar into ShowsSearch.
// A broken value becomes undefined instead of throwing, so a hand-edited link still opens.
// Every key is returned, even undefined: the router lays this object over the raw search,
// and a key left out would let the raw ?page=abc through. undefined never reaches the URL.
export function parseSearch(search: Record<string, unknown>): ShowsSearch {
  return {
    q: toText(search.q),
    genre: toText(search.genre),
    page: toPage(search.page),
  };
}

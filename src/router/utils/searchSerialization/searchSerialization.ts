import { parseSearchWith, stringifySearchWith } from '@tanstack/react-router';

// By default TanStack Router runs every search value through JSON: ?q=1e3 comes back as 1000,
// ?q=null as null, and a typed "24" is written as ?q=%2224%22 to survive the next read.
// Here values stay text. The router's own decoding still turns a canonical number or
// true/false into a number or a boolean, but String() of those gives back exactly the
// text from the URL ("24" → 24 → "24"; "1e3" and "24.0" stay strings), so validateSearch
// loses nothing. Objects are not part of our search, but stay JSON just in case.
const keepText = (value: string): string => value;

export const searchSerialization = {
  parseSearch: parseSearchWith(keepText),
  stringifySearch: stringifySearchWith(JSON.stringify),
};

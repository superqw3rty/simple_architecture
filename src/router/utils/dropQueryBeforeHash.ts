// TanStack's hash history glues the real query (the "?…" before "#") onto the route after "#":
// "/?utm=x#/?q=murder&page=2" is read as page "2?utm=x", which validateSearch drops.
// The app keeps its whole state after "#", so the part before it is removed once, before the
// router reads the address. The page does not reload; the entry keeps its history state.
export function dropQueryBeforeHash(win: Window = window): void {
  const { pathname, search, hash } = win.location;
  if (search === '') {
    return;
  }
  win.history.replaceState(win.history.state, '', `${pathname}${hash}`);
}

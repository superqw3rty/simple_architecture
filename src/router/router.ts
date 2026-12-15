import { createHashHistory, createRouter } from '@tanstack/react-router';

import { routeTree } from './routeTree';
import { dropQueryBeforeHash } from './utils/dropQueryBeforeHash';
import { searchSerialization } from './utils/searchSerialization';

// Before the history reads the address: a "?…" before "#" would break the search after it.
dropQueryBeforeHash();

// The app's router. Hash history (`/#/favorites`): GitHub Pages cannot serve index.html for
// any path, and PR previews live in subfolders (D-57). Only main.tsx imports it (D-72);
// presenters navigate with useNavigate / useSearch. Search values stay text, not JSON.
export const router = createRouter({
  routeTree,
  history: createHashHistory(),
  ...searchSerialization,
});

// Registers the route tree with TanStack Router: useSearch({ from: '/' }), <Link to> and
// navigate() get typed paths and search parameters everywhere in the app.
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

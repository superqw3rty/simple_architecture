// ESLint "flat config": an array of config objects applied top to bottom.
// Each object says "for these files, use these rules"; later objects override earlier ones.
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Every hook exported by React. A view file may not import any of them.
const REACT_HOOKS = [
  'use',
  'useActionState',
  'useCallback',
  'useContext',
  'useDebugValue',
  'useDeferredValue',
  'useEffect',
  'useEffectEvent',
  'useId',
  'useImperativeHandle',
  'useInsertionEffect',
  'useLayoutEffect',
  'useMemo',
  'useOptimistic',
  'useReducer',
  'useRef',
  'useState',
  'useSyncExternalStore',
  'useTransition',
];

const VIEW_MESSAGE =
  'View (.tsx) holds JSX only. Move logic to the presenter logic/useComponentName.ts (docs/ai/architecture.md).';

// D-52: raw server types never leave src/api.
const RAW_API_TYPES = {
  group: ['@/types/api', '@/types/api/*'],
  message: 'Raw API types stay inside src/api. Use domain types (docs/ai/api-layer.md).',
};

// D-56: data changes go through a task and the queryClient singleton, not through a hook.
const NO_MUTATION = {
  name: '@tanstack/react-query',
  importNames: ['useMutation'],
  message:
    'Write data in a task with queryClient from @/api, not useMutation (docs/ai/tasks.md, D-56).',
};

// D-68: outside src/api everything comes from '@/api'; its index.ts decides what is public.
const API_INTERNALS = {
  group: ['@/api/*'],
  message: "Import from '@/api', not from its folders (docs/ai/api-layer.md, D-68).",
};

// D-57: the router is built in src/router and mounted in main.tsx. A presenter navigates with the
// hooks (useSearch, useNavigate, useCanGoBack), a view renders <Link> and <Outlet>, a task never navigates.
const ROUTER_MESSAGE =
  'Routes and the router are created in src/router; a presenter navigates with useNavigate/useSearch (docs/ai/routing.md, D-57).';

const ROUTER_SETUP = {
  name: '@tanstack/react-router',
  importNames: [
    'createRouter',
    'createRootRoute',
    'createRootRouteWithContext',
    'createRoute',
    'createLazyRoute',
    'createRouteMask',
    'createHashHistory',
    'createBrowserHistory',
    'createMemoryHistory',
    'RouterProvider',
  ],
  message: ROUTER_MESSAGE,
};

// The router object would let code navigate around the presenter's hooks.
const ROUTER_MODULE = { group: ['@/router', '@/router/*'], message: ROUTER_MESSAGE };

// A test renders a presenter inside the test router, never the app's hash-history router.
// A regex, not a group: in gitignore syntax '!@/router/testing' cannot re-include a path under '@/router'.
const ROUTER_TESTING = {
  regex: '^@/router(/(?!testing$).*)?$',
  message: "Tests take the test router from '@/router/testing' (docs/ai/routing.md, D-57).",
};

// The router's lower layers come through @tanstack/react-router, so one package is the whole surface.
const ROUTER_CORE = {
  group: ['@tanstack/router-core', '@tanstack/router-core/*', '@tanstack/history'],
  message: "Import router APIs from '@tanstack/react-router' (docs/ai/routing.md, D-57).",
};

// D-84: a screen state is LIST_STATE.list or SEARCH_STATE.idle, never the bare string 'list'.
// A renamed state then breaks the build instead of a comparison that silently never matches.
const STRING = 'Literal[raw=/^[\'"]/]';
const STATE_LITERAL_MESSAGE =
  'Compare and set `state` through LIST_STATE / SEARCH_STATE constants, not string literals (docs/ai/architecture.md, D-84).';
const STATE_LITERALS = [
  `BinaryExpression[operator=/^[!=]==$/][left.name='state'] > ${STRING}.right`,
  `BinaryExpression[operator=/^[!=]==$/][right.name='state'] > ${STRING}.left`,
  `SwitchStatement[discriminant.name='state'] > SwitchCase > ${STRING}.test`,
  `:matches(VariableDeclarator[id.name='state'] > ${STRING}.init, AssignmentExpression[left.name='state'] > ${STRING}.right, Property[key.name='state'] > ${STRING}.value)`,
].map((selector) => ({ selector, message: STATE_LITERAL_MESSAGE }));

const VIEW_ROUTER_MESSAGE =
  'A view renders <Link> and <Outlet> only; useSearch/useNavigate live in the presenter (docs/ai/routing.md, D-57).';

// Import bans shared by every view (block 6) and the entry point (block 6a).
const VIEW_PATHS = [
  { name: 'react', importNames: REACT_HOOKS, message: VIEW_MESSAGE },
  // useQuery & co. are hooks: a view gets data from its presenter.
  {
    name: '@tanstack/react-query',
    allowImportNames: ['QueryClientProvider'],
    message: VIEW_MESSAGE,
  },
];

const VIEW_PATTERNS = [
  // Shared hooks, tasks and utils live in src/logic (D-75), stores in src/stores (D-61): a view reaches them only via its presenter.
  {
    group: ['@/api', '@/api/*', '@/logic', '@/logic/*', '@/stores', '@/stores/*'],
    message: VIEW_MESSAGE,
  },
  RAW_API_TYPES,
  ROUTER_CORE,
];

// A JSX value that is worked out on the spot rather than passed through as is.
const COMPUTED_VALUE = [
  'ArrowFunctionExpression',
  'FunctionExpression',
  'ObjectExpression',
  'TemplateLiteral',
  'ConditionalExpression',
  'LogicalExpression',
  'BinaryExpression',
  'CallExpression',
].join(', ');

const TASK_MESSAGE =
  'A task is a plain function without React: no hooks, no components (docs/ai/tasks.md, D-54).';

const TASK_ROUTER_MESSAGE =
  'A task does not navigate: the presenter does, after the task returns (docs/ai/tasks.md, D-57).';

// D-63: Node resolves only the "imports" field of package.json, not tsconfig paths or Vite aliases.
const NO_ALIAS = {
  group: ['@/*', '@shared', '@shared/*', '@server', '@server/*', '@client', '@client/*', '../../*'],
  message:
    'server/ and shared/ import other folders via #server/* or #shared, nearby files via ./ or ../ (docs/ai/backend.md, D-63).',
};

const HONO = {
  group: ['hono', 'hono/*', '@hono/*'],
  message:
    'Hono only in server/main.ts, server/app.ts and server/routes/; hono/jwt only in server/token/ (docs/ai/backend.md, D-89).',
};

// D-89: hono/jwt sits behind server/token; the transport calls its functions, not the library.
const HONO_JWT = {
  name: 'hono/jwt',
  message: 'JWT goes through #server/token/index.ts (docs/ai/auth.md, D-89).',
};

// D-88: tokens live inside the API layer; nothing else reads browser storage.
const STORAGE_GLOBALS = ['localStorage', 'sessionStorage'].map((name) => ({
  name,
  message: 'Browser storage only in src/api/core/ (docs/ai/auth.md, D-88).',
}));

const FETCH_GLOBAL = {
  name: 'fetch',
  message: 'Network goes through src/api: request() in src/api/core/http (docs/ai/api-layer.md).',
};

const SERVER_REACT_MESSAGE = 'server/ and shared/ do not depend on React (docs/ai/backend.md).';

export default defineConfig([
  // 1. Folders ESLint never looks into.
  globalIgnores(['dist', 'coverage']),

  // 2. Ready-made rule sets: JS basics, strict TypeScript, Rules of Hooks.
  js.configs.recommended,
  tseslint.configs.strict,
  reactHooks.configs.flat.recommended,

  // 3. Code style for every file: a block always gets braces, even a one-liner.
  {
    rules: { curly: ['error', 'all'], 'prefer-const': 'error' },
  },

  // 3a. D-102: imports in fixed groups: side effects, packages, '@/', relative, styles. `eslint --fix` sorts them.
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'simple-import-sort': simpleImportSort },
    rules: {
      'simple-import-sort/imports': [
        'error',
        { groups: [['^\\u0000'], ['^@?\\w'], ['^@/'], ['^\\.'], ['^.+\\.s?css$']] },
      ],
      'simple-import-sort/exports': 'error',
    },
  },

  // 4. Simple Architecture rules for application code.
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    rules: {
      // Files stay short. Blank lines and comments are free.
      'max-lines': ['error', { max: 120, skipBlankLines: true, skipComments: true }],
      // D-40: every function states its return type; only contextually typed callbacks are exempt.
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        {
          allowExpressions: false,
          allowTypedFunctionExpressions: true,
          allowHigherOrderFunctions: false,
        },
      ],
      // Debug output does not ship; an error, because pnpm check passes on warnings (D-52).
      'no-console': 'error',
      // Block 6 replaces this rule for views, so it repeats STATE_LITERALS.
      'no-restricted-syntax': ['error', ...STATE_LITERALS],
      // All network access goes through request() in src/api/core/http (D-68),
      // browser storage — through src/api/core (D-88).
      'no-restricted-globals': ['error', FETCH_GLOBAL, ...STORAGE_GLOBALS],
    },
  },

  // 4a. The API core keeps the tokens: storage is allowed there, fetch still is not.
  {
    files: ['src/api/core/**/*.ts'],
    rules: { 'no-restricted-globals': ['error', FETCH_GLOBAL] },
  },

  // 5. The single exception to the fetch ban: the HTTP client itself.
  {
    files: ['src/api/core/http/http.ts'],
    rules: { 'no-restricted-globals': 'off' },
  },

  // 5a. The API layer knows nothing about React. From TanStack Query it takes only
  // the framework-free parts: the client, its cache, queryOptions() and hashKey() (D-101).
  {
    files: ['src/api/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'src/api does not depend on React (docs/ai/api-layer.md).' },
            {
              name: '@tanstack/react-query',
              allowImportNames: ['QueryClient', 'QueryCache', 'queryOptions', 'hashKey'],
              message:
                'src/api uses only QueryClient, QueryCache, queryOptions, hashKey (docs/ai/api-layer.md).',
            },
            {
              name: '@tanstack/react-router',
              message: 'src/api does not navigate (docs/ai/api-layer.md, D-57).',
            },
          ],
          patterns: [
            {
              group: ['@/logic/hooks', '@/logic/hooks/*', '@/components', '@/components/*'],
              message: 'src/api does not depend on UI (docs/ai/api-layer.md).',
            },
            {
              group: ['@/router', '@/router/*', ...ROUTER_CORE.group],
              message: 'src/api does not navigate (docs/ai/api-layer.md, D-57).',
            },
          ],
        },
      ],
    },
  },

  // 5b. Raw server types stay inside src/api: hooks and presenters work with domain types (D-52).
  // No useMutation: writes are tasks (D-56). Views (.tsx) and tasks get the same bans
  // in blocks 5c and 6: each block replaces no-restricted-imports, it does not merge it.
  // Router (D-57): presenters use its hooks, but neither build routes nor touch the router object.
  {
    files: ['src/**/*.ts'],
    ignores: ['src/api/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [NO_MUTATION, ROUTER_SETUP],
          patterns: [RAW_API_TYPES, API_INTERNALS, ROUTER_MODULE, ROUTER_CORE],
        },
      ],
    },
  },

  // 5b'. Tests of presenters get a router only from '@/router/testing' (memory history).
  {
    files: ['src/**/*.test.ts'],
    ignores: ['src/api/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [NO_MUTATION, ROUTER_SETUP],
          patterns: [RAW_API_TYPES, API_INTERNALS, ROUTER_TESTING, ROUTER_CORE],
        },
      ],
    },
  },

  // 5b''. src/router is where the routes, the history and the router itself are created.
  {
    files: ['src/router/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: [NO_MUTATION], patterns: [RAW_API_TYPES, API_INTERNALS, ROUTER_CORE] },
      ],
    },
  },

  // 5c. Tasks know nothing about React (D-54): the cache is the queryClient singleton from @/api.
  {
    files: ['**/tasks/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [{ name: 'react', message: TASK_MESSAGE }],
          patterns: [
            {
              group: ['@tanstack/react-router', '@/router', '@/router/*', ...ROUTER_CORE.group],
              message: TASK_ROUTER_MESSAGE,
            },
            {
              group: ['react-dom', 'react-dom/*', '@tanstack/react-*', '!@tanstack/react-router'],
              message: TASK_MESSAGE,
            },
            {
              group: ['@/logic/hooks', '@/logic/hooks/*', '@/components', '@/components/*'],
              message: TASK_MESSAGE,
            },
            RAW_API_TYPES,
            API_INTERNALS,
          ],
        },
      ],
    },
  },

  // 6. View layer: every .tsx is a view, and a view has no logic.
  {
    files: ['src/**/*.tsx'],
    plugins: { react },
    // An explicit version: "detect" reads package.json through APIs that ESLint 10 removed.
    settings: { react: { version: '19' } },
    rules: {
      // Every element of a list has a stable key; <></> in a list must become <Fragment key>.
      'react/jsx-key': ['error', { checkFragmentShorthand: true, warnOnDuplicates: true }],
      // No React hooks, no shared hooks, no API calls: only the component's own presenter.
      'no-restricted-imports': [
        'error',
        {
          paths: [
            ...VIEW_PATHS,
            // D-57: a link is JSX; reading or changing the URL is the presenter's job.
            {
              name: '@tanstack/react-router',
              allowImportNames: ['Link', 'Outlet'],
              message: VIEW_ROUTER_MESSAGE,
            },
          ],
          patterns: [...VIEW_PATTERNS, ROUTER_MODULE],
        },
      ],
      // Closes the loophole React.useState(...) without a named import.
      'no-restricted-syntax': [
        'error',
        ...STATE_LITERALS,
        {
          selector: "MemberExpression[object.name='React'][property.name=/^use([A-Z]|$)/]",
          message: VIEW_MESSAGE,
        },
        // onClick={() => onSelect(label)} is a handler with a body: the presenter returns a ready one.
        {
          selector:
            'JSXAttribute[name.name=/^on[A-Z]/] > JSXExpressionContainer > :matches(ArrowFunctionExpression, FunctionExpression)',
          message: VIEW_MESSAGE,
        },
        // D-28: one way to declare a component.
        {
          selector: 'ExportNamedDeclaration > FunctionDeclaration',
          message:
            'Declare a component as export const Name: FC<NameProps> = (props) => … (docs/ai/code-style.md, D-28).',
        },
        // D-57: <Link search={(prev) => …}> or to={`…${id}`} computes the target: the presenter returns it ready.
        {
          selector: `JSXOpeningElement[name.name='Link'] > JSXAttribute[name.name=/^(to|search|params|hash|state)$/] > JSXExpressionContainer > :matches(${COMPUTED_VALUE})`,
          message:
            'Compute where a <Link> goes in the presenter and pass a ready value (docs/ai/routing.md, D-57).',
        },
        // D-87: variant={isPressed ? 'filled' : 'outline'} picks a value: the presenter returns it ready.
        // A ternary that only switches an attribute on (`? 'page' : undefined`) and className (D-29) stay allowed.
        {
          selector:
            "JSXAttribute[name.name!='className'] > JSXExpressionContainer > ConditionalExpression[consequent.type='Literal'][alternate.type='Literal']",
          message:
            'Pick the value in the presenter and pass it ready: variant={iconVariant} (docs/ai/boundaries.md, D-87).',
        },
      ],
    },
  },

  // 6a. The entry point mounts the router: the one view that may import it and RouterProvider.
  {
    files: ['src/main.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            ...VIEW_PATHS,
            {
              name: '@tanstack/react-router',
              allowImportNames: ['RouterProvider'],
              message: 'main.tsx only mounts the router (docs/ai/routing.md, D-57).',
            },
          ],
          patterns: VIEW_PATTERNS,
        },
      ],
    },
  },

  // 7. Accessibility of the markup (D-44): alt texts, ARIA roles and attributes, labels.
  {
    files: ['src/**/*.tsx'],
    ...jsxA11y.flatConfigs.recommended,
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      // role="list" on <ul> is not redundant: Safari drops list semantics with list-style: none.
      'jsx-a11y/no-redundant-roles': ['error', { ul: ['list'] }],
    },
  },

  // 8. Backend and API contract (D-58). Node runs these files as is, so the only aliases are
  // #server/* and #shared from package.json "imports" (D-63), always with .ts. Hono lives in the transport layer only, tasks never see it.
  // This block replaces 5c for server/tasks, so it repeats the React ban.
  {
    files: ['server/**/*.ts', 'shared/**/*.ts'],
    languageOptions: { globals: globals.node },
    rules: {
      'max-lines': ['error', { max: 120, skipBlankLines: true, skipComments: true }],
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        {
          allowExpressions: false,
          allowTypedFunctionExpressions: true,
          allowHigherOrderFunctions: false,
        },
      ],
      'no-restricted-imports': [
        'error',
        { paths: [{ name: 'react', message: SERVER_REACT_MESSAGE }], patterns: [NO_ALIAS, HONO] },
      ],
    },
  },

  // 8a. The transport layer may import Hono, but not hono/jwt (D-89); aliases stay banned.
  {
    files: ['server/main.ts', 'server/app.ts', 'server/routes/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { paths: [HONO_JWT], patterns: [NO_ALIAS] }] },
  },

  // 8b. server/token is the one home of hono/jwt (D-89); the rest of Hono stays banned there.
  {
    files: ['server/token/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          // 'hono' as a group pattern would hide 'hono/jwt' from the '!' re-include, so it is a path.
          paths: [
            { name: 'react', message: SERVER_REACT_MESSAGE },
            { name: 'hono', message: HONO.message },
          ],
          patterns: [NO_ALIAS, { ...HONO, group: ['hono/*', '!hono/jwt', '@hono/*'] }],
        },
      ],
    },
  },

  // 8c. Tests may build requests and forged tokens with Hono directly.
  {
    files: ['server/**/*.test.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [NO_ALIAS] }] },
  },

  // 9. Tooling files run in Node, not in the browser.
  {
    files: ['*.{js,ts}', 'scripts/**/*.mjs', '.claude/hooks/**/*.mjs'],
    languageOptions: { globals: globals.node },
  },
]);

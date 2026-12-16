# ДЗ-3, шаг 7: шапка, звезда и избранное для гостя и вошедшего

Руководство к §7 из `hw3-plan.md`. Удаляется вместе с ним после сдачи ДЗ.

## 1. Что уже есть и чего нет

Есть: сервер с токенами, `@/api` (сам хранит и обновляет токены; `favoriteQueries.list/count({ enabled })`), таски `login` и `logout`, страница `/login` с проверенным `redirect`, хук `useSession`.

Нет: интерфейс пока не различает гостя и вошедшего. Гость видит «Favorites», жмёт звезду и получает ошибку, открывает `/favorites` и видит сбой загрузки. Выйти из аккаунта нельзя.

Пять правил `AGENTS.md` действуют как обычно: view без логики, логика в `logic/`, файл ≤ 120 строк, папки повторяют экран, сеть только через `@/api`. Правила про вход — `docs/ai/auth.md`, про фокус — `docs/ai/accessibility.md`. Макеты — Figma, секция `HW3 · Auth` (`docs/design/figma.md`).

Каждый подшаг — зелёный `pnpm check` и свой коммит.

## 7.1. «Гость» и «ещё не знаем» — разные вещи

**Зачем.** `useSession` отдаёт `isSignedIn: false` в трёх случаях: ответ ещё не пришёл, запрос сессии упал, сервер ответил «никого». Уводить на `/login` можно только в третьем, иначе вошедший вылетит на вход при перезагрузке.

**`useSession`** дополни полями:

| Поле | Когда истинно |
|---|---|
| `isGuest` | сервер ответил `user: null` (данные есть, пользователя нет) |
| `isFailed` | запрос упал и данных нет |
| `retry` | функция: повторить запрос сессии (`refetch`) |

`user`, `isSignedIn`, `isLoading` не меняются.

**Новый хук `src/logic/hooks/useRequireSignIn/`** — `useRequireSignIn(redirect: string): void`. Эффект: если `isGuest` — `navigate({ to: '/login', search: { redirect }, replace: true })`. `replace`, чтобы «Назад» не возвращал на закрытую страницу и не зацикливал.

Тесты: у гостя адрес стал `/login` с `redirect`; у вошедшего, во время загрузки и после сбоя адрес не меняется.

**Правило.** В `auth.md` («Клиент») описан состав `useSession` — обнови его через skill `add-rule` вместе с записью в `decisions.md`.

Коммит: `Add guest state and useRequireSignIn`.

## 7.2. Охрана `/favorites`

В `useFavorites`:

- `useRequireSignIn('/favorites')`;
- `useQuery(favoriteQueries.list({ enabled: isSignedIn }))`;
- состояние страницы считается в таком порядке: `isFailed` сессии → `error`; не `isSignedIn` или список грузится → `loading`; дальше как сейчас;
- `onRetry`: при `isFailed` вызывает `retry` сессии, иначе `refetch` списка. Фокус на `<main>` остаётся в обоих случаях.

**Подводный камень.** У выключенного запроса `isLoading` равен `false`, а данных нет. Без явной ветки гость и пользователь с ещё не пришедшей сессией увидят пустой список с текстом «0 shows».

Тесты: гость → переход; сессия грузится → `loading`, запроса избранного нет; сбой сессии → `error`. В существующих тестах `useFavorites` положи сессию в кеш:

```ts
queryClient.setQueryData(authQueries.session().queryKey, { user: { email: 'alice@mail.com' } });
```

Коммит: `Guard the favorites page`.

## 7.3. Звезда у гостя

Только презентер `useFavoriteButton` (и тип `isPressed` в нём).

| | Гость (`isGuest`) | Остальные |
|---|---|---|
| `label` | `Sign in to favorite <name>` | `Favorite <name>` |
| `isPressed` | `undefined` | `isFavorite` |
| `iconVariant` | `outline` | по `isFavorite` |
| `onClick` | переход на `/login?redirect=<текущий адрес>` | таска `toggleFavorite` |

- `aria-pressed` у гостя не выводится: это уже не переключатель (`accessibility.md`). `undefined` React не рендерит, view менять не нужно.
- Переход — обычный, без `replace`: «Назад» должен вернуть к выдаче.
- Адрес берётся в момент клика: `const router = useRouter()`, затем `router.state.location.href` — это путь с параметрами без `#`, тот формат, который принимает `parseLoginSearch`.
- Пока сессия неизвестна, звезда работает как у вошедшего: если токена нет, таска вернёт `signedOut`.

**Подводный камень.** Презентеру теперь нужны роутер и `QueryClient`: существующие тесты на `renderHook` упадут. Переведи их на `renderHookWithRouter` с сессией в кеше.

Тесты: гость — имя, нет `isPressed`, адрес после клика с `redirect=/?q=murder&page=2`, таска не вызвана.

Коммит: `Send a guest from the star to the login page`.

## 7.4. Шапка гостя

- Новый компонент `TopBar/SignInLink/`: `<Link to="/login" search={search}>Sign in</Link>`. Презентер берёт адрес реактивно — `useRouterState({ select: (s) => s.location.href })` — и отдаёт `search: { redirect }`. Стиль — по макету `SignInLink` (Default / Hover / Focus).
- `useTopBar` получает `isLinksVisible` и читает `useSession`, отдаёт флаги `hasSignIn` (`isLinksVisible && isGuest`) и `hasFavorites` (`isLinksVisible && isSignedIn`). Пока сессия неизвестна, оба ложны: шапка не должна мигать чужим вариантом.
- Во view внутри `.link`: `{hasSignIn && <SignInLink />}`, `{hasFavorites && <FavoritesLink … />}`.
- `FavoritesLink` монтируется только у вошедшего, поэтому `enabled` ему не нужен.

Тесты `useTopBar`: понадобится `QueryClientProvider`; три состояния сессии и `isLinksVisible: false`.

Коммит: `Show a sign-in link to guests`.

## 7.5. Блок аккаунта и выход

Дерево:

```
src/components/TopBar/Account/
  index.ts
  Account.tsx           # email и Button variant="ghost" «Log out»
  Account.module.scss
  constants.ts
  logic/
    useAccount.ts
    useAccount.test.ts
```

`useTopBar` отдаёт `hasAccount` (то же условие, что `hasFavorites`; можно один флаг).

**Презентер `useAccount`** отдаёт `email`, `isPending`, `onLogout`.

- Повторное нажатие во время запроса игнорируется. `disabled` не ставь — кнопка в фокусе его потеряет; достаточно `aria-busy`.
- **С `/favorites` сначала переход, потом выход:** `await navigate({ to: '/' })`, затем `logout()`. В обратном порядке таска запишет гостя, пока страница избранного ещё открыта, и `useRequireSignIn` уведёт на `/login` раньше, чем ты уйдёшь на `/`.
- После `logout()` — `showToast`. Таска не бросает, ветки ошибки нет.
- Email обрезается CSS (`text-overflow: ellipsis`), полный — в `title`.

**Фокус после выхода.** Кнопка «Log out» исчезает вместе с блоком, и фокус падает на `<body>`. Блок сам себя спасти не может, он размонтирован. Это делает `useTopBar`: хранит `signInRef` и в эффекте, когда вошедший стал гостем **и** `document.activeElement === document.body`, фокусирует ссылку. Условие про `body` не даёт отнять фокус, если человек уже ушёл дальше. `SignInLink` получает ref пропом. На `/favorites` этого не нужно: после перехода фокус ставит на `h1` хук `usePageHeading`.

**Toast после выхода** (согласовано пользователем 2026-12-16): вид `removed`, текст «You’re signed out.». Нового вида и стилей не нужно; иконка — пустая звезда, как у `removed`. Отдельного макета нет.

**Раскладка** (`TopBar.module.scss`):

| Ширина | Где блок |
|---|---|
| от 1200 | в строке шапки перед «Favorites» |
| 768–1199 | отдельной строкой под всей шапкой |
| 375 | отдельной строкой между логотипом и поиском |

- Добавь область `account`, но только когда блок есть (например, `data-account='true'` на `header`). Пустая строка `grid-template-areas` всё равно получит `gap` и сдвинет шапку гостя.
- Проверь все три `data-layout`: `plain`, `expanded` (стартовый экран, строки `auto auto 1fr`), `inline`.
- Порядок в DOM — brand, slot, account, link, как на десктопе.
- Файл стилей приблизится к 120 строкам: при необходимости вынеси области в partial.

Тесты `useAccount`: выход вызывает таску и показывает toast; второе нажатие не вызывает её снова; с `/favorites` адрес становится `/` до вызова таски. Таску подмени `vi.mock`, как в `useLogin.test.ts`. Тест `useTopBar`: фокус встаёт на ссылку только при переходе «вошёл → гость».

Коммит: `Add account block with log out`.

## 7.6. Проверка

`ACCESS_TOKEN_TTL_SECONDS=20` в `.env`, `preview_start` для `server` и `dev`.

1. Гость: в шапке «Sign in», звёзды выключены. Звезда на `/?q=murder&page=2` → вход → та же выдача.
2. `/#/favorites` гостем → `/login`; после входа — избранное.
3. Перезагрузка `/#/favorites` вошедшим не выкидывает на вход.
4. Log out на поиске: фокус на «Sign in», звёзды погасли, счётчика нет.
5. Log out на `/favorites`: открылся `/`, а не `/login`.
6. Остановить сервер и перезагрузить `/#/favorites`: сообщение об ошибке с повтором, не `/login`.
7. 375, 768, 1200, 1440, длинный email (тема у приложения одна, тёмная). Скриншоты, сверка с макетом.

Перед последним коммитом — skill `arch-review`.

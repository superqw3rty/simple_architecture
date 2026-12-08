# ДЗ-3: план работ

Требования и галочки — `hw3.md`. Правила и устройство токенов — `docs/ai/auth.md`, решения — D-88…D-93. Этот файл — порядок шагов для отдельных сессий; после сдачи ДЗ удаляется, как `hw2-plan.md`.

Порядок: **2 → 3 → 4**, затем **6 → 7**, в конце **8**. Шаг 5 (Figma) не зависит от кода, но должен быть согласован до 6. После шага 2 клиент работает с избранным только после шага 3 (`X-Client-Id` больше нет). Шаг 1 (правила) сделан.

Каждый шаг заканчивается зелёным `pnpm check`; коммит — по шагу (`docs/ai/git.md`).

## 2. Сервер (`server/`, `shared/`)

Подробный разбор с кодом, тестами и подводными камнями — **`hw3-step2-server.md`**. Здесь — только порядок и коммиты.

- **2.1** `shared/auth.ts` (контракт D-95: `User`, `Session { user: User | null }` — уже в коде) + `server/token/` (единственный `hono/jwt`, `type` в payload, `exp` в секундах, `utils/parseTtl`, `secret.ts`) — `Add JWT token module and auth contract`.
- **2.2a** `entities/refreshTokens/`: `Map<jti, userId>` без сроков (D-96): `put`, `take` (прочитать и удалить), `delete`, `reset`, лимит — `Add refresh token store`.
- **2.2b** механически `ClientId` → `UserId`, `MAX_FAVORITES_PER_USER` в сущности и тасках; в роутах меняется только имя поля в `searchShows` — `Rename favorites owner from client to user`.
- **2.3** `ValidationError`/`UnauthorizedError` → 400/401; таски `issueTokens`, `login` + `utils/normalizeEmail`, `refreshSession`, `logout` — `Add login, refresh and logout tasks`.
- **2.4** `routes/middleware/user/` (`readUser`, `requireUser`) вместо `clientId`, `routes/auth/` (`login`, `refresh`, `logout`, `session`), избранное и поиск на `userId`, CORS с `Authorization` и `POST`; сквозные тесты через `app.request()` — `Replace client id with JWT user on the API`.
- **2.5** `pnpm check`, ручная проверка `Invoke-RestMethod`, `arch-review`. Фронт до шага 3 получает 401 на избранное — это ожидаемо.

## 3. Клиент: `@/api`

- `core/authTokens/` вместо `core/clientId/`: `get/set/clearAuthTokens` поверх `localStorage` с запасным хранением в памяти (механика из `clientId.ts`).
- `core/refresh/`: `refreshTokens()` — один общий промис на все упавшие запросы; `POST /api/auth/refresh`, новая пара в `authTokens`.
- `core/http/http.ts`: Bearer access, `POST`; на 401 у запроса, ушедшего с access (кроме `/api/auth/*`): `refreshTokens()` и один повтор; провал → `clearAuthTokens()` и исходная 401.
- `auth/`: `login(email)` (сохраняет пару, возвращает `User`), `logout()` (`POST /logout`, `clearAuthTokens()` в `finally`), `fetchSession`, `authQueries.session()` (`all()`), `isInvalidEmailError` (400), `isUnauthorizedError` (401).
- `favoriteQueries.list/count({ enabled })`.
- `core/queryClient`: `QueryCache.onError` на 401 → `invalidateQueries(authQueries.all())`.
- `src/api/index.ts`: наружу `login`, `logout`, `authQueries`, `isInvalidEmailError`, `isUnauthorizedError`.
- Тесты: refresh и повтор, один refresh на параллельные 401, провал refresh, `login`/`logout` пишут и стирают токены.

## 4. Клиент: таски `src/logic/tasks/`

- `login/`: `{ error: 'invalidEmail' | 'failed' | null }`; `setQueryData(authQueries.session().queryKey, { user })`, `removeQueries(favoriteQueries.all())`, `invalidateQueries(showQueries.all())`.
- `logout/`: сессия `{ user: null }`, тот же сброс кешей, не бросает.
- `toggleFavorite`: ошибка `signedOut` (`isUnauthorizedError`) + инвалидация сессии; текст toast — в `getResultToast`.
- Тесты на каждое значение `error`.

## 5. Figma

Файл `fQvS5QfBtUC7AWGkEH9YC9`, skill `figma-use`, токены и компоненты файла (`docs/design/figma.md`):
- `/login`: поле с подписью, кнопка «Sign in»; состояния: обычное, ошибка email, ожидание; мобильный и десктоп.
- Шапка: гость («Sign in» вместо «Favorites») и вошедший (email с обрезкой, «Log out», «Favorites» со счётчиком); на поиске и на избранном.
- Звезда гостя — та же, имя «Sign in to favorite <show>».

Согласовать с пользователем до шага 6.

## 6. UI: `/login` (skill `new-component`)

- `src/router/routeTree.ts`: маршрут `/login`, `validateSearch` → `redirect` через `src/router/utils/parseLoginSearch.ts` (только `/…`, не `//…`) + тест.
- `src/pages/Login/`: `TopBar`, `h1` через `usePageHeading`, форма из `ui/TextInput` и `ui/Button`.
- Презентер `useLogin`: черновик email в `useState`, `onSubmit` → таска `login`, `isPending`, текст ошибки; успех → `redirect` или `/` с `replace`; вошедшего — на `/`.
- a11y: `type="email"`, `autocomplete="email"`, `aria-invalid`, `aria-describedby`.

## 7. UI: шапка, звезда, избранное

- `src/logic/hooks/useSession/` → `{ user, isSignedIn, isLoading }`; `src/logic/hooks/useRequireSignIn/` (гость → `/login?redirect=…`, `replace`).
- `TopBar/Account/`: гость — «Sign in» с `redirect` на текущий адрес; вошедший — email и «Log out» (таска `logout`, toast, фокус на «Sign in», с `/favorites` — на `/`). Пока сессия грузится — блок не показывается.
- `FavoritesLink` — только у вошедшего (`useTopBar`).
- `FavoriteButton`: гость — переход на вход с `redirect`, без таски; имя «Sign in to favorite X».
- `Favorites`: `useRequireSignIn('/favorites')`, `favoriteQueries.list({ enabled: isSignedIn })`.
- Тесты презентеров через `@/router/testing`.

## 8. Деплой и сдача

- `deploy/README.md`: строка `JWT_SECRET=…` в `/etc/tv-shows-api.env` (генерация — `auth.md`), смена секрета разлогинивает всех; положить секрет на VM.
- `pnpm check`, skill `arch-review`, галочки в `hw3.md`.

## Проверка в браузере

`.env`: `ACCESS_TOKEN_TTL_SECONDS=20`; `preview_start` `server` и `dev`.
- Гость: звезда → `/login` → обратно к той же выдаче; `/#/favorites` → логин.
- Вход: email в шапке; 2 шоу; Logout; другой email — пусто; снова первый — 2 шоу.
- Через 20 секунд звезда работает; в Network `401 → /api/auth/refresh → повтор`; в `localStorage` новая пара.
- Старый refresh после Logout → 401.
- Рестарт `server`: после истечения access — гость без ошибок в консоли.
- Перезагрузка сохраняет вход; поддельный токен — гость; неверный email — ошибка у поля.
- Мобильная ширина, тёмная тема. Скриншоты.

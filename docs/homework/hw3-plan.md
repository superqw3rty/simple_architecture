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

## 3. Клиент: `@/api` (и 401 на сервере)

Подробный разбор с кодом — **`hw3-step3.md`** (3.0–3.5).

Порядок — снизу вверх. Модуль — папка с `<name>.ts`, `<name>.test.ts`, `index.ts` (`check:arch`). Каждый подшаг — зелёный `pnpm check` и свой коммит.

- **3.0** Сервер: плохой токен — 401, а не гость. Иначе `/session` и поиск с истёкшим access отвечают 200, и клиент не узнаёт, что пора делать refresh. — `Reject an invalid access token with 401`.
  - `readUser`: нет заголовка `Authorization` (или он пуст) → гость; заголовок есть, но это не валидный Bearer access → `UnauthorizedError`.
  - Подключать не на `/*`, а там, где нужен пользователь: `/shows/*`, `/favorites/*`, `GET /auth/session`. `login`, `refresh`, `logout` и `health` плохой access не волнует.
  - Тесты: `user.test.ts` (гость только без заголовка, остальное — 401); поиск и `/session` с плохим токеном → 401; `login`/`refresh`/`logout` с ним работают; у ответа 401 есть CORS-заголовок.
  - Правила (skill `add-rule`): `auth.md` (контракт `/session`: «всегда 200» → 401 на плохой токен; описание `readUser`), `backend.md`, новое решение в `decisions.md` (уточняет D-92, D-95).
- **3.1** `core/authTokens/`: `getAuthTokens(): TokenPair | null`, `setAuthTokens`, `clearAuthTokens` поверх `localStorage` с запасным хранением в памяти (механика из `clientId.ts`). Пара — одной записью; битый JSON или не та форма → `null`. `clientId` пока не трогать. — `Add auth token storage`.
- **3.2** `core/refresh/`: `refreshTokens(send)` — `POST /api/auth/refresh`, новая пара в `authTokens`. `send` — параметр (это `request`) с узким типом, объявленным в самом `refresh.ts`; `http` не импортируется вовсе: иначе цикл `http ↔ refresh`, а свой `fetch` запрещён ESLint. — `Add shared token refresh`.
  - Один общий промис, пока запрос идёт; после завершения сбрасывается. `signal` вызывающего в него не передаётся.
  - Токены стираются только на 400/401. Сеть и 5xx пару не трогают.
  - После `await`: если сохранённый refresh уже не тот, что отправляли (logout, другая вкладка), — ничего не писать и не стирать.
- **3.3** `core/http/`: `POST`, `Authorization: Bearer` только на `/api/*`. 401 у запроса, ушедшего с access (кроме `/api/auth/login`, `refresh`, `logout`; `/session` повторяется): если access в хранилище уже другой — сразу повтор, иначе `refreshTokens(request)`. Повтор один — если после refresh пара новая или стёрта (без токена поиск и сессия ответят как гостю, избранное — снова 401). Пара осталась прежней (сеть, 5xx) → исходная 401. Удалить `core/clientId/`, заменить `X-Client-Id` в `http.test.ts` и тестах `add/remove/fetchFavorites`, поправить комментарии «this browser». — `Send access token and retry after refresh`.
- **3.4** `auth/`: `login(email)` (сохраняет пару, возвращает `User`), `logout()` (`POST /logout`, `clearAuthTokens()` в `finally`; без токенов в сеть не идёт), `fetchSession(signal)`, `authQueries.all()/session()`, `isInvalidEmailError` (400, в `login/`), `isUnauthorizedError` (401, в `core/ApiError`; D-100), `index.ts` ресурса. `fetchSession` — обычный `GET`: истёкший access обрабатывает `http` (3.0, 3.3). — `Add auth endpoints and session query`.
- **3.5** Кеш: `favoriteQueries.list/count({ enabled })` — параметр необязательный (по умолчанию `true`), чтобы презентеры не менять до шага 7. `core/queryClient`: `QueryCache.onError` на 401 → `invalidateQueries` по `SESSION_KEY`; ключ объявлен в `core/queryClient`, `authQueries` берёт его оттуда (`core` не знает про ресурсы). — `Refresh session when a query gets 401`.
  - Ошибку самого запроса сессии `onError` пропускает: иначе при недоступном `/refresh` получится цикл «401 → инвалидация → 401».
  - `core/refresh`: refresh отклонён и пара стёрта → тоже инвалидировать `SESSION_KEY`. Повтор поиска без токена вернёт 200, и `onError` не сработает, а email остался бы в шапке.
- **3.6** `src/api/index.ts`: наружу `login`, `logout`, `authQueries`, `isInvalidEmailError`, `isUnauthorizedError`. `pnpm check`, `arch-review`, проверка в браузере с `ACCESS_TOKEN_TTL_SECONDS=20` (входа в UI ещё нет — пару положить в `localStorage` из ответа `/login`). — `Expose auth API`.

Тесты: refresh и повтор, один refresh на параллельные 401, провал refresh (401 и сеть), logout во время refresh, сессия и поиск с истёкшим access, повтор гостем после отклонённого refresh, нет цикла на 401 сессии, `login`/`logout` пишут и стирают токены.

## 4. Клиент: таски `src/logic/tasks/`

Подробный разбор — **`hw3-step4.md`**. Общий для входа и выхода сброс кеша — таска `applySession/`.

- `login/`: `{ error: 'invalidEmail' | 'failed' | null }`; `setQueryData(authQueries.session().queryKey, { user })`, `removeQueries(favoriteQueries.all())`, `invalidateQueries(showQueries.all())`.
- `logout/`: сессия `{ user: null }`, тот же сброс кешей, не бросает.
- `toggleFavorite`: ошибка `signedOut` (`isUnauthorizedError`) + инвалидация сессии; текст toast — в `getResultToast`.
- Тесты на каждое значение `error`.

## 5. Figma

Файл `fQvS5QfBtUC7AWGkEH9YC9`, skill `figma-use`, токены и компоненты файла (`docs/design/figma.md`):
- `/login`: поле с подписью, кнопка «Sign in»; состояния: обычное, ошибка email, ожидание; мобильный и десктоп.
- Шапка: гость («Sign in» вместо «Favorites») и вошедший (email с обрезкой, «Log out», «Favorites» со счётчиком); на поиске и на избранном.
- Звезда гостя — та же, имя «Sign in to favorite <show>».

Сделано, согласовано 2026-12-11: секция `HW3 · Auth`, описание — `docs/design/figma.md`. В шагах 6 и 7 учесть то, чего нет выше: сбой входа (`failed`) — «Couldn’t sign in. Please try again.» под полем без красной рамки; на `/login` в шапке только логотип; уже 1200px email и «Log out» — отдельной строкой.

## 6. UI: `/login` (skill `new-component`)

Подробный разбор — **`hw3-step6.md`** (6.1–6.6). Сверх списка ниже: `TopBar` без «Favorites» (6.2) и `useSession` переехал сюда из шага 7 (6.3).

- `src/router/routeTree.ts`: маршрут `/login`, `validateSearch` → `redirect` через `src/router/utils/parseLoginSearch/parseLoginSearch.ts` (только `/…`, не `//…`) + тест.
- `src/pages/Login/`: `TopBar`, `h1` через `usePageHeading`, форма из `ui/TextInput` и `ui/Button`.
- Презентер `useLogin`: черновик email в `useState`, `onSubmit` → таска `login`, `isPending`, текст ошибки; успех → `redirect` или `/` с `replace`; вошедшего — на `/`.
- a11y: `type="email"`, `autocomplete="email"`, `aria-invalid`, `aria-describedby`.

## 7. UI: шапка, звезда, избранное

Подробный разбор — **`hw3-step7.md`** (7.1–7.6); там, где он расходится со списком ниже, верен он.

- `src/logic/hooks/useSession/` — уже есть с шага 6; `src/logic/hooks/useRequireSignIn/` (гость → `/login?redirect=…`, `replace`).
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
- Перезагрузка сохраняет вход; поддельная пара токенов — гость; неверный email — ошибка у поля.
- Мобильная ширина, тёмная тема. Скриншоты.

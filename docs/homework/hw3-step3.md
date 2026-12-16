# ДЗ-3, шаг 3: подробный разбор

Руководство к §3 из `hw3-plan.md`. Удаляется вместе с ним после сдачи ДЗ.

## 3.0. Плохой токен — 401, а не гость

### Зачем

Сейчас `readUser` не различает «токена нет» и «токен плохой»: в обоих случаях гость и 200. Поэтому с истёкшим access `/session` говорит «ты гость», а поиск отдаёт `isFavorite: false`, и клиенту не по чему понять, что пора делать refresh.

| Заголовок `Authorization` | Было | Станет |
|---|---|---|
| нет или пустой | гость | гость |
| валидный Bearer access | пользователь | пользователь |
| всё остальное: мусор, истёк, refresh вместо access, `Basic` | гость | **401** |

Это только для ручек, которым важен пользователь. `login`, `refresh`, `logout`, `health` заголовок не читают: иначе с истёкшим access нельзя было бы ни обновить сессию, ни выйти.

Порядок — «сначала тест». **Тесты из шагов 1 и 4 уже в коде** — начинай с шага 2.

### Шаг 1. Тесты middleware

`server/routes/middleware/user/user.test.ts`: тест `makes a guest of %j` и тест про refresh-токен замени на:

```ts
it.each([undefined, ''])('makes a guest of %j', async (header) => {
  expect(await (await send('/read', header)).json()).toEqual({ userId: null });
});

it.each(['Bearer', 'Bearer ', 'Bearer garbage', 'Basic YTpi'])(
  'answers 401 to %j',
  async (header) => {
    expect((await send('/read', header)).status).toBe(401);
  },
);

it('does not take a refresh token for an access token', async () => {
  const response = await send('/read', `Bearer ${await signRefreshToken(EMAIL, 'j1')}`);

  expect(response.status).toBe(401);
});

it('answers 401 to an expired access token', async () => {
  // Signed "in 1970", so it ran out long ago.
  const response = await send('/read', `Bearer ${await signAccessToken(EMAIL, 0)}`);

  expect(response.status).toBe(401);
});
```

Запусти — новые кейсы с 401 должны упасть:

```powershell
pnpm exec vitest run server/routes/middleware/user
```

### Шаг 2. Middleware

`server/routes/middleware/user/user.ts`:

```ts
// No header is a guest. A header that is not a valid access token is a 401, not a guest:
// that is how the client learns it has to refresh.
export const readUser = createMiddleware<AppEnv>(async (c, next) => {
  const header = c.req.header('Authorization');

  c.set('userId', header ? await readBearer(header) : null);

  await next();
});

async function readBearer(header: string): Promise<string> {
  const token = header.startsWith(BEARER) ? header.slice(BEARER.length).trim() : '';
  const userId = token === '' ? null : await verifyAccessToken(token);

  if (userId === null) {
    throw new UnauthorizedError('Invalid or expired token');
  }

  return userId;
}
```

`requireUser` не меняется: он по-прежнему отвечает 401 гостю без заголовка. Тесты шага 1 теперь зелёные.

- `header ? … : null` — пустая строка тоже гость.
- Причину (истёк, подделан) наружу не сообщаем: клиенту в любом случае нужен refresh.

### Шаг 3. Где подключать

`server/app.ts` — вместо `app.use('/*', readUser)`:

```ts
// Only where the user matters: login, refresh and logout must work with an expired access.
// After CORS: a preflight carries no token, and a 401 still needs the CORS headers.
app.use('/auth/session', readUser);
app.use('/shows/*', readUser);
app.use('/favorites/*', readUser);
```

- Строки стоят **до** `app.route(...)`: Hono выполняет обработчики в порядке регистрации.
- `/favorites/*` совпадает и с самим `/favorites`.
- Новая ручка, которой нужен пользователь, должна получить свою строку здесь. Для избранного забывчивость безопасна: `requireUser` ответит 401.

В `server/routes/auth/auth.ts` поправь комментарий над `/session`:

```ts
// 200 for a guest too: no token is a normal answer. A bad token never gets here (readUser).
```

### Шаг 4. Тесты ручек

`server/routes/auth/auth.test.ts`:

```ts
it('answers 401 to a session with a bad token', async () => {
  expect((await app.request('/api/auth/session', bearer('garbage'))).status).toBe(401);
});

it('signs in, refreshes and logs out whatever the Authorization header says', async () => {
  const send = (path: string, body: object): Promise<Response> =>
    Promise.resolve(
      app.request(`/api/auth${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer garbage' },
        body: JSON.stringify(body),
      }),
    );

  const first = await send('/login', { email: 'alice@mail.com' });
  const { refreshToken } = await json<LoginResponse>(first);
  const second = await send('/refresh', { refreshToken });
  const pair = await json<TokenPair>(second);
  const last = await send('/logout', { refreshToken: pair.refreshToken });

  expect([first.status, second.status, last.status]).toEqual([200, 200, 200]);
});
```

`server/routes/shows/shows.test.ts`:

```ts
it('answers 401 to a bad token without asking TVmaze', async () => {
  const response = await app.request('/api/shows?q=murder', {
    headers: { Authorization: 'Bearer garbage' },
  });

  expect(response.status).toBe(401);
  expect(fetchMock).not.toHaveBeenCalled();
});
```

`server/app.test.ts` — без этого заголовка браузер на Pages не отдаст клиенту статус 401, и refresh не запустится:

```ts
it('keeps the CORS headers on a 401', async () => {
  const response = await app.request('/api/favorites', {
    headers: { Origin: 'http://localhost:5173', Authorization: 'Bearer garbage' },
  });

  expect(response.status).toBe(401);
  expect(response.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:5173');
});
```

`favorites.test.ts` менять не нужно: он уже ждёт 401 на `Bearer garbage`.

### Шаг 5. Правила

Можно попросить: «добавь правило» (skill `add-rule`). Вручную:

1. `docs/ai/auth.md`, таблица «Контракт»: в строке `GET /session` колонка «Ошибки» — «401 — токен прислан, но плохой; без токена — 200».
2. `docs/ai/auth.md`, «Сервер», пункт про `readUser`: подключён в `app.ts` после CORS к `/auth/session`, `/shows/*`, `/favorites/*`; нет заголовка → `null`, плохой → 401. Добавить «почему»: иначе клиент не узнаёт, что access истёк.
3. `docs/ai/backend.md`, «Избранное и пользователь»: гость — это запрос **без** токена.
4. `docs/ai/decisions.md`: запись **D-98** по формату файла и строка в индексе. Было: плохой токен — гость. Решение: 401. Почему: см. «Зачем». Отклонено: refresh из `fetchSession`, когда ответ «гость» (не лечит поиск); обновление на сервере (пришлось бы слать refresh в каждом запросе). Пометить D-92 и D-95 «уточнено D-98».
5. Поискать старые формулировки (`всегда 200`, `isFavorite: false`) в `docs/ai/`.

### Шаг 6. Проверка и коммит

```powershell
pnpm check
```

Руками, при запущенном `pnpm dev:server`. Первая команда должна вернуть выдачу, вторая — ошибку 401:

```powershell
Invoke-RestMethod "http://localhost:3001/api/shows?q=murder"
```

```powershell
Invoke-RestMethod "http://localhost:3001/api/shows?q=murder" -Headers @{ Authorization = "Bearer garbage" }
```

Текущий фронт `Authorization` не шлёт, поэтому поиск в приложении работает как раньше.

Коммит: `Reject an invalid access token with 401`.

---

## 3.1. Хранилище токенов `core/authTokens/`

**Коммит:** `Add auth token storage`. Подшаг не меняет поведение приложения: модуль пока никто не вызывает, `clientId` и `http` остаются как есть.

### Контекст

После входа клиент получает пару токенов (`TokenPair` из `#shared`: `accessToken`, `refreshToken`). Её надо пережить перезагрузку страницы, поэтому пара лежит в `localStorage` (`auth.md`, «Клиент»). Знать про токены должен только слой `src/api`, и этот модуль — единственное место, где с ними работают напрямую. Его будут вызывать `http` (3.3, взять access), `refresh` (3.2, взять и обновить пару) и `login`/`logout` (3.4, записать и стереть).

Образец механики — `core/clientId/clientId.ts`: `localStorage` и запасной вариант в памяти на случай, когда хранилище недоступно (приватный режим, заблокированные cookie).

### Что сделать

Папка `src/api/core/authTokens/` с тремя файлами (`check:arch` требует именно их):

```
authTokens.ts
authTokens.test.ts
index.ts          # export { clearAuthTokens, getAuthTokens, setAuthTokens } from './authTokens';
```

Публичные функции:

```ts
getAuthTokens(): TokenPair | null
setAuthTokens(tokens: TokenPair): void
clearAuthTokens(): void
```

Поведение:

| Функция | Что делает |
|---|---|
| `getAuthTokens` | читает пару из `localStorage`; нет записи, битый JSON или не та форма → `null`; хранилище недоступно (бросает) → пара из памяти |
| `setAuthTokens` | запоминает пару в памяти и пишет в `localStorage`; если запись бросила, пара остаётся только в памяти, ошибка наружу не выходит |
| `clearAuthTokens` | стирает и память, и `localStorage`; не бросает, если хранилище недоступно |

### Требования и почему так

1. **Пара — одна запись под одним ключом** (например `'authTokens'`, JSON). Две отдельные записи (`accessToken` и `refreshToken`) можно прочитать «наполовину обновлёнными»: другая вкладка обновила только одну. Ротация refresh это обязательно сломает.
2. **Форму читаемого значения проверять.** В хранилище может лежать что угодно: чужой код, ручная правка, остаток старой версии. Пара валидна, только если это объект, где `accessToken` и `refreshToken` — непустые строки. Всё остальное — `null`, а не исключение и не `as TokenPair`.
3. **Запасная память не должна воскрешать вышедшего.** Память читается только когда `localStorage` бросил исключение. Если читать её всегда как запасную («нет в хранилище → возьми из памяти»), то вход, выход в другой вкладке и обновление страницы вернули бы старую пару. Поэтому «хранилище ответило пустым» — это `null`, а не повод заглянуть в память.
4. **Ни одна функция не бросает.** Для остального кода «токенов нет» и «хранилище сломано» — одно и то же. Не заводи собственные классы ошибок.
5. **Токены не пишем в лог и в сообщения ошибок.** Ни `console.log` (в `src/` он под запретом ESLint), ни `new Error(tokens…)`.
6. **Не трогаем лишнее:** `core/clientId/` не удаляем (его заменит 3.3), `http.ts` не правим, из `src/api/index.ts` модуль не экспортируем: токены не выходят из слоя.

Известное упрощение, которое трогать не нужно: если `localStorage` читается, но запись в него падает (переполнение), `getAuthTokens` вернёт старую пару из хранилища, а не новую из памяти. Для учебного проекта это редкий случай.

### Тесты (`authTokens.test.ts`)

Среда `jsdom`, `localStorage` настоящий. Перед каждым тестом: `localStorage.clear()` и `clearAuthTokens()`, чтобы память не протекала между кейсами. Образец — `clientId.test.ts`.

| Кейс | Ожидание |
|---|---|
| ничего не записано | `getAuthTokens()` → `null` |
| `setAuthTokens(pair)` → `getAuthTokens()` | `pair`; в `localStorage` ровно одна запись с JSON этой пары |
| пара, записанная «снаружи» прямо в `localStorage` | `getAuthTokens()` её читает (это то, что видит вторая вкладка или перезагрузка) |
| `set` дважды разными парами | вернётся вторая |
| `clearAuthTokens()` после `set` | `getAuthTokens()` → `null`, записи в `localStorage` нет |
| в хранилище `'{oops'`, `'null'`, `'42'`, `'[]'`, `'{}'`, `'{"accessToken":"a"}'`, `'{"accessToken":"","refreshToken":"r"}'`, `'{"accessToken":1,"refreshToken":"r"}'` | `null` без исключения (`it.each`) |
| `getItem` бросает (`vi.spyOn(Storage.prototype, 'getItem')`) после `set` | возвращается пара из памяти |
| `setItem` бросает | `set` не бросает, пара читается из памяти (когда `getItem` тоже недоступен) |
| `removeItem` бросает | `clear` не бросает |
| вход, затем стирание из «другой вкладки» (`localStorage.removeItem(…)` напрямую) | `getAuthTokens()` → `null`, память не воскрешает пару (требование 3) |

После каждого теста с подменой — `vi.restoreAllMocks()`.

### Готово, когда

- `pnpm check` зелёный: формат, типы, lint, `check:arch`, тесты;
- `authTokens.ts` короче 120 строк, у каждой функции явный тип результата (`explicit-function-return-type`), в `index.ts` только реэкспорт;
- `git status` показывает только `src/api/core/authTokens/`;
- коммит `Add auth token storage`.

### Подсказки

- Память — переменная модуля: `let memoryTokens: TokenPair | null = null;`.
- Проверку формы вынеси в маленькую функцию `isTokenPair(value: unknown): value is TokenPair` рядом с остальным кодом: так `getAuthTokens` останется короткой.
- Ключ хранилища — константа на уровне модуля, как `STORAGE_KEY` в `clientId.ts`.

---

## 3.2. Общий refresh `core/refresh/`

**Коммит:** `Add shared token refresh`. Подшаг не меняет поведение приложения: `refreshTokens` пока никто не вызывает (его подключит 3.3). `http.ts` не трогаем.

### Коротко: что написать

Одну функцию, которая меняет старую пару токенов на новую. Тесты уже лежат в `src/api/core/refresh/refresh.test.ts`, нужно создать рядом два файла.

`index.ts`:

```ts
export { refreshTokens } from './refresh';
```

`refresh.ts` — заполнить комментарии кодом:

```ts
import type { RefreshResponse } from '#shared';
import { ApiError } from '../ApiError';
import { clearAuthTokens, getAuthTokens, setAuthTokens } from '../authTokens';

/** Функция отправки запроса. В тестах это заглушка, в 3.3 — `request`. */
type Send = <T>(url: string, config: { method: 'POST'; body: unknown }) => Promise<T>;

/** Идущий сейчас refresh; null — никто не обновляется. */
let inFlight: Promise<void> | null = null;

async function runRefresh(send: Send): Promise<void> {
  // 1. Взять пару из getAuthTokens(). Пары нет — выйти.
  // 2. В try отправить refresh-токен:
  //    const next = await send<RefreshResponse>('/api/auth/refresh', {
  //      method: 'POST',
  //      body: { refreshToken: tokens.refreshToken },
  //    });
  // 3. Сохранить next через setAuthTokens, но только если в хранилище
  //    всё ещё тот refresh-токен, который отправляли.
  // 4. В catch: если это ApiError со статусом 400 или 401 и в хранилище
  //    всё ещё тот же refresh-токен — clearAuthTokens().
  //    Любую другую ошибку молча проглотить.
}

export function refreshTokens(send: Send): Promise<void> {
  // 1. Если inFlight не null — вернуть его.
  // 2. Иначе: inFlight = runRefresh(send), а когда он закончится
  //    (.finally) — снова записать null.
  // 3. Вернуть inFlight.
}
```

Дальше в разделе объясняется, почему именно так.

### Контекст

Access живёт 15 минут. Когда он истёк, сервер отвечает 401 (3.0), а клиент должен молча обменять refresh на новую пару и повторить запрос. Обмен — это `POST /api/auth/refresh` с телом `{ refreshToken }`, ответ — новая `TokenPair`. Ротация одноразовая: старый refresh после обмена мёртв (`auth.md`, «Ротация»).

Из этого следуют две главные трудности, ради которых и нужен отдельный модуль:

1. **Параллельные 401.** Страница отправляет сразу несколько запросов (поиск, счётчик избранного, сессия). Все получают 401 одновременно. Если каждый пойдёт обновляться сам, первый обменяет refresh, а остальные отправят уже мёртвый токен, получат 401 и **сотрут пару** — пользователь выйдет без причины. Поэтому refresh один на всех: пока запрос в пути, все вызывающие ждут один и тот же промис.
2. **Мир меняется, пока идёт запрос.** За время `await` пользователь мог нажать «Log out», или другая вкладка уже обновила пару. Ответ, который пришёл «по старому состоянию», нельзя слепо записывать или по нему стирать.

### Почему `send` — параметр

Refresh должен отправить `POST`, а свой `fetch` запрещён ESLint (`fetch` — только в `core/http/http.ts`). Значит, отправлять надо через `request`. Но `http` в 3.3 сам вызывает `refreshTokens`. Если `refresh` импортирует `http`, а `http` импортирует `refresh`, получится цикл.

Решение: `refreshTokens` **не импортирует `http`**, а получает функцию отправки параметром. `http` передаёт в неё самого себя:

```ts
// 3.3, в http.ts
await refreshTokens(request);
```

Тип параметра описываем в `refresh.ts` сами, узким (нужно только то, что используется). Из `http` не импортируется ничего, даже `import type`. Так `request` из 3.3 подойдёт под этот тип, а в 3.2 тесты подставляют заглушку:

```ts
type Send = <T>(url: string, config: { method: 'POST'; body: unknown }) => Promise<T>;
```

(В `RequestConfig` метода `POST` пока нет, его добавит 3.3. Из-за узкого типа это не мешает: к 3.2 `request` не подключается.)

> Это уточнение плана: в `hw3-plan.md` было «из `http` берётся тип через `import type`». Узкий локальный тип проще и вообще не создаёт зависимости.

### Что сделать

Папка `src/api/core/refresh/` с тремя файлами:

```
refresh.ts
refresh.test.ts
index.ts          # export { refreshTokens } from './refresh';
```

Публичная функция:

```ts
refreshTokens(send: Send): Promise<void>
```

Она **не бросает** и **ничего не возвращает**. Результат — состояние `authTokens`: пара заменена, стёрта или осталась как была. Вызывающий (`http`, 3.3) после `await` сам смотрит в `getAuthTokens()` и решает, повторять ли запрос. Так ему не нужно ловить ошибки refresh и различать их виды.

### Алгоритм

```
refreshTokens(send):
  если refresh уже идёт → вернуть тот же промис
  иначе запустить обмен; когда он закончится (успех или нет) → забыть промис

обмен:
  sent = getAuthTokens()
  если sent нет → выйти (отправлять нечего, запрос в сеть не идёт)
  try:
    next = await send('/api/auth/refresh', { method: 'POST', body: { refreshToken: sent.refreshToken } })
    если сейчас в хранилище всё ещё sent.refreshToken → setAuthTokens(next)
  catch (error):
    если error — отказ (ApiError со статусом 400 или 401)
       и в хранилище всё ещё sent.refreshToken → clearAuthTokens()
    иначе ничего не делать
```

### Требования и почему так

1. **Один общий промис.** Переменная модуля `let inFlight: Promise<void> | null`. Пока она не `null`, `refreshTokens` возвращает её, а `send` второй раз не вызывает. Сбрасывается в `finally` **и при успехе, и при ошибке**: иначе после первого сбоя refresh больше никогда не запустится.
2. **В `send` не передаём `signal` вызывающего.** Refresh общий: если первый запрос отменили (пользователь ушёл со страницы), нельзя обрывать обмен, который ждут остальные. Именно поэтому в конфиг `send` входят только `method` и `body`.
3. **Стираем пару только на 400 и 401.** Это значит: «сервер видел наш refresh и отверг его» (отозван, истёк, подделан). Сеть (`ApiError` со статусом `0`), 5xx, неожиданное исключение (не `ApiError`) говорят лишь «не получилось сейчас». Пара остаётся: пользователь вернёт связь и останется вошедшим. Если стереть на сбое сети, пропадание Wi-Fi на минуту разлогинивает человека.
4. **Сверка после `await`.** Хранилище сравниваем по **refresh-токену** (он однозначно показывает «ту же» пару): `getAuthTokens()?.refreshToken === sent.refreshToken`.
   - Пока шёл запрос, нажали «Log out» → в хранилище `null` → ответ не записываем (иначе вышедший пользователь тут же снова оказывается вошедшим).
   - Другая вкладка обновила пару → в хранилище другой refresh → не затираем её чужой (и не стираем по отказу: наш токен уже мёртв, а у вкладки живой).
5. **Нет токенов — нет запроса.** Если `getAuthTokens()` вернул `null`, `send` не вызывается. Гость ничего не обновляет.
6. **Токены не пишем в лог и в тексты ошибок.**
7. **Не трогаем лишнее:** `http.ts`, `src/api/index.ts` и `queryClient` не правим. Инвалидацию сессии при стёртой паре добавит 3.5, сейчас её нет.

Известное ограничение, которое закрывать не нужно: две **вкладки** могут запустить refresh одновременно (общий промис живёт внутри одной вкладки). Вторая получит 401 на уже обменянный токен, но благодаря сверке (п. 4) она не сотрёт пару, которую успела записать первая.

### Тесты (`refresh.test.ts`)

Среда `jsdom`, `localStorage` настоящий. `send` — `vi.fn()`, сеть не нужна. Перед каждым тестом: `localStorage.clear()` и `clearAuthTokens()`; после — `vi.restoreAllMocks()`. Ответ, который можно завершить вручную, делается из «отложенного» промиса (`new Promise` + сохранённые `resolve`/`reject`): так тест сам выбирает момент, когда запрос «приходит».

| Кейс | Ожидание |
|---|---|
| есть пара, `send` отвечает новой | `send` вызван один раз с `'/api/auth/refresh'` и `{ method: 'POST', body: { refreshToken: 'refresh-1' } }`; в хранилище новая пара |
| в вызов `send` не попал `signal` | второй аргумент не содержит поля `signal` |
| нет токенов | `send` не вызван, промис завершился без ошибки |
| три `refreshTokens(send)` подряд, пока запрос не завершён | `send` вызван один раз; все три промиса — один и тот же объект; все завершаются |
| после завершения вызвать ещё раз | `send` вызван второй раз (промис сброшен) |
| после **неудачного** refresh вызвать ещё раз | `send` вызван снова (промис сбрасывается и при ошибке) |
| `send` отвечает 401 (`new ApiError('x', 401)`) | пара стёрта, `refreshTokens` не бросает |
| `send` отвечает 400 | пара стёрта |
| `send` отвечает 500 | пара осталась прежней, ошибки нет |
| сетевая ошибка (`new ApiError('x', 0)`) | пара осталась прежней |
| `send` бросает не `ApiError` (`new TypeError('boom')`) | пара осталась прежней, ошибки нет |
| «Log out» во время запроса: `clearAuthTokens()` до ответа, затем успешный ответ | в хранилище по-прежнему `null` (ответ не записан) |
| другая вкладка обновила пару во время запроса: `setAuthTokens(OTHER)` до ответа, затем успешный ответ | в хранилище `OTHER`, а не пара из ответа |
| то же, но ответ — 401 | в хранилище остаётся `OTHER` (не стёрта) |

В тестах используйте `ApiError` из `'../ApiError'` и пары вроде `PAIR`/`OTHER` из тестов `authTokens`. Между тестами промис модуля сбрасывается сам (`finally`), поэтому каждый тест обязан **дождаться** завершения своего `refreshTokens` (`await`), иначе следующий получит чужой общий промис.

### Готово, когда

- `pnpm check` зелёный: формат, типы, lint, `check:arch`, тесты;
- `refresh.ts` короче 120 строк, у каждой функции явный тип результата, в `index.ts` только реэкспорт;
- в `refresh.ts` нет импорта из `'../http'` и нет `fetch`;
- `git status` показывает только `src/api/core/refresh/` (и правку `hw3-plan.md`/`hw3-step3.md`, если вы поправили доки);
- коммит `Add shared token refresh`.

### Подсказки

- Общий промис удобно писать так: `inFlight ??= runRefresh(send).finally(() => { inFlight = null; });  return inFlight;`.
- Проверку «это отказ сервера» вынесите в функцию: `error instanceof ApiError && (error.status === 400 || error.status === 401)`.
- Сверку после `await` тоже вынесите (`isStillCurrent(sent)`): она нужна и на успехе, и на отказе.
- `runRefresh` — `async`-функция, внутри которой ловятся все ошибки `send`: тогда `refreshTokens` по построению не бросает.

---

## 3.3. `http` шлёт токен и повторяет запрос после refresh

**Коммит:** `Send access token and retry after refresh`.

### Что должно получиться

Сейчас `request` ничего не знает про вход и шлёт старый заголовок `X-Client-Id`, который сервер больше не читает. После этого подшага:

1. к каждому запросу на `/api/*` он прикладывает access-токен;
2. если сервер ответил 401, он обновляет токен (`refreshTokens` из 3.2) и отправляет тот же запрос ещё раз.

Вызывающий код об этом не узнаёт: он просто получает данные.

```
request('/api/favorites')
  → GET /api/favorites     Authorization: Bearer A1   ← 401, A1 истёк
  → POST /api/auth/refresh { refreshToken: R1 }       ← 200, пара A2 + R2
  → GET /api/favorites     Authorization: Bearer A2   ← 200
возвращает список
```

### Что сделать

1. В `core/http/http.ts` — три изменения: метод `POST`, заголовок `Authorization`, повтор после 401.
2. Удалить папку `core/clientId/`.
3. Поправить тесты и комментарии, где остался `X-Client-Id`.

### Шаг 1. Метод `POST`

Он нужен для refresh (и в 3.4 для входа и выхода):

```ts
method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
```

### Шаг 2. Вынести отправку в функцию `send`

Теперь один и тот же запрос иногда уходит дважды, с разными токенами. Поэтому `fetch` переезжает в отдельную функцию. Это почти тот же код, что сейчас лежит в первом `try`, но вместо `X-Client-Id` — токен из параметра:

```ts
/** One exchange with the server. Any HTTP status is a response, not an error. */
async function send(
  url: string,
  { method = 'GET', params, body, signal }: RequestConfig,
  accessToken: string | undefined,
): Promise<Response> {
  const hasBody = body !== undefined;
  const headers = {
    ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
    ...(hasBody && { 'Content-Type': 'application/json' }),
  };

  try {
    return await fetch(buildUrl(url, params), {
      method,
      headers,
      body: hasBody ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    throw new ApiError('Network error. Check your connection and try again.', 0, { cause: error });
  }
}
```

### Шаг 3. Повтор после 401

Это главная часть, её напишите сами по комментариям:

```ts
/** A 401 from these is the answer itself, a new access token would not change it. */
const NO_REFRESH_URLS = ['/api/auth/login', '/api/auth/refresh', '/api/auth/logout'];

/** True when the stored token is no longer the one that got the 401, so a retry makes sense. */
async function renewAccessToken(rejected: string): Promise<boolean> {
  // 1. Если в хранилище всё ещё токен rejected — await refreshTokens(request).
  // 2. Вернуть true, если access в хранилище теперь НЕ равен rejected.
}

export async function request<T>(url: string, config: RequestConfig = {}): Promise<T> {
  // 1. Токен берём только для своего API:
  //    url начинается с '/api/' → getAuthTokens()?.accessToken, иначе undefined.
  // 2. let response = await send(url, config, accessToken);
  // 3. Если response.status === 401, и токен был, и url не из NO_REFRESH_URLS,
  //    и renewAccessToken вернул true —
  //    отправить ещё раз с токеном, который лежит в хранилище СЕЙЧАС.
  // 4. Дальше без изменений: !response.ok → ApiError, иначе прочитать JSON.
}
```

`renewAccessToken` покрывает все случаи одной проверкой:

| Что в хранилище после 401 | Что делаем |
|---|---|
| тот же access | вызываем refresh |
| ↳ refresh удался, access новый | повторяем с новым |
| ↳ refresh отклонён, пара стёрта | повторяем без токена: поиск и сессия ответят как гостю, избранное — снова 401 |
| ↳ refresh не дошёл (сеть, 500), access прежний | не повторяем, наружу уходит 401 |
| уже другой access (обновил соседний запрос или вкладка) | refresh не нужен, повторяем с ним |
| пусто (пользователь вышел) | refresh не нужен, повторяем без токена |

### Почему именно так

- **Повтор ровно один.** Повторяем через `send`, а не через `request`: если и повтор получит 401, это будет обычная ошибка, а не бесконечный круг.
- **`/api/auth/refresh` обязательно в исключениях.** Refresh сам идёт через `request`. Если на его 401 снова вызвать `refreshTokens`, он вернёт тот же идущий промис, и запрос будет ждать сам себя вечно.
- **`/api/auth/session` не в исключениях.** После перезагрузки через 15 минут именно он первым получит 401 и должен обновить токен.
- **Токен только на `/api/*`.** Чужой сайт не должен получить наш токен.
- **`refreshTokens(request)`** — тот самый параметр `send` из 3.2. Цикла импортов нет: `http` импортирует `refresh`, обратно ничего.

### Шаг 4. Убрать `clientId`

| Где | Что сделать |
|---|---|
| `src/api/core/clientId/` | удалить папку целиком |
| `core/http/http.ts` | убрать импорт `getClientId` |
| `core/http/http.test.ts` | убрать `vi.mock('../clientId', …)`; тест про `X-Client-Id` заменить тестом про `Authorization`; в тесте «sends the body as JSON» в `headers` остаётся только `Content-Type` |
| тесты `addFavorite`, `removeFavorite`, `fetchFavorites` | убрать ожидание `X-Client-Id` в `headers` (заголовки проверяет тест `http`) |
| комментарии в `addFavorite.ts`, `removeFavorite.ts`, `fetchFavorites.ts` | «of this browser» → «of the signed-in user», без `X-Client-Id` |
| комментарий в `shared/shows.ts` | то же |

### Тесты (`http.test.ts` и `http.auth.test.ts`, D-99)

`localStorage` настоящий (`setAuthTokens` в начале теста, очистка в `beforeEach`), `fetch` — заглушка, которая отвечает по очереди (`mockResolvedValueOnce`) или смотрит на URL.

| Кейс | Ожидание |
|---|---|
| есть токены, запрос на `/api/…` | есть `Authorization: Bearer <access>` |
| токенов нет | заголовка нет |
| чужой URL при наличии токенов | заголовка нет |
| 401 → refresh 200 → повтор 200 | вернулись данные; три вызова `fetch`; в повторе новый токен |
| два запроса получили 401 одновременно | refresh вызван один раз, оба вернули данные |
| пока запрос шёл, в хранилище появился другой access | повтор с ним, без refresh |
| refresh ответил 401 | пара стёрта, повтор без `Authorization` |
| refresh ответил 500 | `ApiError` со статусом 401, повтора нет, пара на месте |
| повтор тоже получил 401 | `ApiError` 401, второго refresh нет |
| 401 без токена | `ApiError` 401, один вызов `fetch` |
| 401 от `/api/auth/login`, `refresh`, `logout` | один вызов `fetch` |
| 401 от `/api/auth/session` | refresh и повтор |
| 403 или 500 | refresh не вызывается |

### Готово, когда

- `pnpm check` зелёный;
- `http.ts` не длиннее 120 строк;
- поиск по `src/` и `shared/` не находит `clientId` и `X-Client-Id`;
- коммит `Send access token and retry after refresh`.

В браузере поиск должен работать как раньше. Входа в интерфейсе ещё нет, поэтому избранное отвечает 401 — так и было до этого шага.

---

## 3.4. Вход, выход и сессия: `src/api/auth/`

**Коммит:** `Add auth endpoints and session query`.

### Задача

Клиент уже умеет хранить токены (3.1), обновлять их (3.2) и прикладывать к запросам (3.3). Но получить их ему неоткуда: войти нечем. Нужно сделать три запроса к серверу (войти, выйти, узнать, кто вошёл) и помощников к ним. Интерфейс не меняется, эти функции пока никто не вызывает.

### Что создать

Новый ресурс `src/api/auth/`, по образцу `src/api/favorites/`. Четыре модуля, в каждом `<name>.ts`, `<name>.test.ts`, `index.ts`:

```
src/api/auth/
  login/                  # войти по email
  logout/                 # выйти
  fetchSession/           # кто сейчас вошёл
  authQueries/            # фабрика запроса сессии для useQuery
  index.ts
```

Типы запросов и ответов уже есть в `#shared` (`shared/auth.ts`). Запросы — только через `request` из `'../../core/http'`, токены — через `'../../core/authTokens'`.

### 1. `login`

```ts
login(email: string): Promise<User>
```

1. `POST /api/auth/login` с телом `{ email }`. Ответ — `LoginResponse`: два токена и `user`.
2. Сохранить токены: `setAuthTokens({ accessToken, refreshToken })`. Ровно эти два поля, `user` в хранилище не нужен.
3. Вернуть `user`.

Ошибку не ловить: если запрос упал, она уходит вызывающему, а токены не меняются.

Email не проверять и не приводить к нижнему регистру: это делает сервер.

### 2. `logout`

```ts
logout(): Promise<void>
```

1. Взять пару `getAuthTokens()`. Пары нет — просто выйти, в сеть не ходить.
2. `POST /api/auth/logout` с телом `{ refreshToken }`.
3. `clearAuthTokens()` — в `finally`.

Почему `finally`: пользователь нажал «Выйти» и должен выйти, даже если сети нет. Ошибка запроса при этом уходит вызывающему (её поймает таска в шаге 4).

### 3. `fetchSession`

```ts
fetchSession(signal?: AbortSignal): Promise<Session>
```

`GET /api/auth/session`, образец — `fetchFavorites`. Ответ `{ user: { email } }` или `{ user: null }` для гостя. Гость — это не ошибка.

Про истёкший токен думать не нужно: `http` сам обновит его и повторит запрос.

### 4. `authQueries`

Образец — `favoriteQueries`, только проще:

| Что | Значение |
|---|---|
| `authQueries.all()` | ключ `['auth']` |
| `authQueries.session()` | `queryOptions` с ключом `['auth', 'session']`, `queryFn` вызывает `fetchSession(signal)`, `staleTime: Infinity` |

Почему `Infinity`: кто вошёл, меняется только по нашим действиям (вход, выход) или по ответу 401 (3.5). Перезапрашивать по таймеру незачем.

Тип результата `session()`:

```ts
type SessionKey = readonly ['auth', 'session'];
type SessionOptions = ReturnType<typeof queryOptions<Session, Error, Session, SessionKey>>;
```

### 5. `isInvalidEmailError` и `isUnauthorizedError`

```ts
isInvalidEmailError(error: unknown): boolean   // ApiError со статусом 400
isUnauthorizedError(error: unknown): boolean   // ApiError со статусом 401
```

Своих папок у них нет (D-100):

- `isInvalidEmailError` — в `auth/login/login.ts`: 400 значит «плохой email» только у входа;
- `isUnauthorizedError` — в `core/ApiError/ApiError.ts`: 401 значит «нужно войти» у любого запроса.

Обе уже написаны вместе с тестами. Нужны, чтобы остальной код не знал про HTTP-статусы.

### 6. `auth/index.ts`

```ts
export { authQueries } from './authQueries';
export { isInvalidEmailError, login } from './login';
export { logout } from './logout';
```

`fetchSession` наружу не выходит: читать из React можно только через фабрику. `src/api/index.ts` не трогать, это 3.6.

### Тесты

`fetch` — заглушка через `vi.stubGlobal`. Токены — только через функции `core/authTokens`: прямой `localStorage` вне `src/api/core` запрещён ESLint и в тестах. Образцы — тесты в `src/api/favorites/`.

| Модуль | Что проверить |
|---|---|
| `login` | уходит `POST /api/auth/login` с `{ email }`; в хранилище только два токена; возвращается `user`; при 400 бросает и токены не меняются |
| `logout` | уходит `POST /api/auth/logout` с `{ refreshToken }`; токены стёрты; при 500 и без сети токены тоже стёрты, а промис отклонён; без токенов `fetch` не вызывается |
| `fetchSession` | `GET /api/auth/session` с `signal`; ответ возвращается как есть, и для гостя тоже; при 500 бросает |
| `authQueries` | ключ `session()` начинается с `all()`; `staleTime` — `Infinity`; `fetchQuery` ходит на `/api/auth/session` |

### Порядок работы

1. `fetchSession`, затем `authQueries`.
2. `login`, затем `logout`.
3. `auth/index.ts`.

### Готово, когда

- `pnpm check` зелёный;
- `src/api/index.ts` не изменён;
- коммит `Add auth endpoints and session query`.

---

## 3.5. Сессия в кеше узнаёт, что пользователь вышел

**Коммит:** `Refresh session when a query gets 401`.

### Задача

Кто вошёл, приложение узнаёт из запроса сессии (`authQueries.session()`) и держит ответ в кеше вечно (`staleTime: Infinity`). Если refresh-токен умер (прошло 5 дней, сервер перезапустили), токены стираются, а в кеше всё ещё лежит `{ user: { email } }`. В шапке так и будет висеть email человека, который уже не вошёл.

Нужно сказать кешу «сессия устарела, спроси заново» в двух случаях:

1. refresh отклонён и пара стёрта;
2. какой-то запрос данных всё-таки получил 401.

«Сказать заново спросить» — это `invalidateQueries({ queryKey: SESSION_KEY })`.

Заодно гостю не нужно запрашивать избранное: ему всё равно ответят 401.

### Что сделать

| № | Где | Что |
|---|---|---|
| 1 | `core/queryClient` | объявить `SESSION_KEY` |
| 2 | `auth/authQueries` | брать ключ оттуда |
| 3 | `core/queryClient` | на 401 от любого запроса инвалидировать сессию |
| 4 | `core/refresh` | после стирания пары инвалидировать сессию |
| 5 | `favorites/favoriteQueries` | параметр `enabled` |

### 1. Ключ сессии

В `queryClient.ts`:

```ts
/** The key of the session query. Declared here because core must not import a resource. */
export const SESSION_KEY = ['auth', 'session'] as const;
```

И экспортировать из `core/queryClient/index.ts` рядом с `queryClient`.

### 2. `authQueries`

Вместо `['auth', 'session'] as const` в `queryKey` — `SESSION_KEY` из `'../../core/queryClient'`. Тип: `type SessionKey = typeof SESSION_KEY;`. Поведение не меняется, тесты `authQueries` остаются зелёными.

### 3. Реакция на 401

У `QueryClient` есть общий обработчик ошибок всех запросов:

```ts
export function createQueryClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query): void => {
        // Если это 401 (isUnauthorizedError из '../ApiError')
        // и упал НЕ запрос самой сессии —
        // void client.invalidateQueries({ queryKey: SESSION_KEY });
      },
    }),
    defaultOptions: { /* как сейчас */ },
  });

  return client;
}
```

Как понять, что упал запрос сессии: `query.queryHash === hashKey(SESSION_KEY)` (`hashKey` — из `@tanstack/react-query`).

**Почему сессию пропускаем.** Иначе так: запрос сессии получил 401 → инвалидируем сессию → она запрашивается снова → снова 401 → и по кругу. Такое возможно, когда `/refresh` недоступен.

### 4. Refresh отклонён

В `refresh.ts`, там, где вызывается `clearAuthTokens()`:

```ts
clearAuthTokens();
void queryClient.invalidateQueries({ queryKey: SESSION_KEY });
```

**Почему пункта 3 мало.** После отклонённого refresh `http` повторяет запрос без токена. Поиск для гостя отвечает 200, ошибки нет, `onError` не срабатывает.

Только когда пара действительно стёрта: на успехе, на сбое сети, на 500 и при паре от другой вкладки инвалидировать нечего.

### 5. `enabled` у избранного

```ts
favoriteQueries.list({ enabled: false })   // запрос не уходит
favoriteQueries.list()                     // как раньше, enabled: true
```

То же для `count`. Параметр необязательный, чтобы не менять компоненты: гостя они начнут различать в шаге 7.

```ts
interface FavoritesQueryParams {
  enabled?: boolean;
}

list: ({ enabled = true }: FavoritesQueryParams = {}) => // передать enabled в listOptions и дальше в queryOptions
```

### Тесты

| Файл | Что проверить |
|---|---|
| `queryClient.test.ts` | запрос упал с 401 → сессия помечена устаревшей (`getQueryState(SESSION_KEY)?.isInvalidated`); с 500 → нет; 401 у самого запроса сессии → `invalidateQueries` не вызван |
| `refresh.session.test.ts` (новый, D-99) | refresh ответил 400 или 401 → `invalidateQueries` вызван с `SESSION_KEY`; успех, 500, пара из другой вкладки → не вызван |
| `favoriteQueries.test.ts` | без параметра `enabled: true`; с `{ enabled: false }` → `false`, у `list` и `count` |

В тестах `refresh` — `vi.spyOn(queryClient, 'invalidateQueries')`. Отдельный файл нужен, потому что в `refresh.test.ts` не хватает места до лимита 120 строк.

### Готово, когда

- `pnpm check` зелёный;
- компоненты и `src/api/index.ts` не изменены;
- коммит `Refresh session when a query gets 401`.

В интерфейсе пока ничего не поменяется: сессию он ещё не показывает.

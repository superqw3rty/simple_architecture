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

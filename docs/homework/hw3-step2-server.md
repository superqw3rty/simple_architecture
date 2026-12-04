# ДЗ-3, шаг 2: сервер — подробный разбор

Пошаговое руководство к §2 из `hw3-plan.md`. Правила — `docs/ai/auth.md`, `docs/ai/backend.md`; решения — D-88…D-93. Удаляется вместе с `hw3-plan.md` после сдачи ДЗ.

Порядок — снизу вверх: **контракт → токены → хранилища → таски → HTTP**. Нижний слой не знает о верхнем, поэтому каждый подшаг можно написать, протестировать и закоммитить отдельно. Клиент ничего не замечает до 2.4: там исчезает `X-Client-Id`.

| Подшаг | Что появляется | Коммит |
|---|---|---|
| 2.1 | `server/token/` (`shared/auth.ts` уже есть) | `Add JWT token module and auth contract` |
| 2.2a | `server/entities/refreshTokens/` | `Add refresh token store` |
| 2.2b | `ClientId` → `UserId` | `Rename favorites owner from client to user` |
| 2.3 | ошибки, таски `login`, `refreshSession`, `logout`, `issueTokens` | `Add login, refresh and logout tasks` |
| 2.4 | `routes/utils/user/`, `routes/auth/`, `app.ts` | `Replace client id with JWT user on the API` |

Перед каждым коммитом — `pnpm check`.

---

## 2.1. Контракт и модуль токенов

### Зачем

JWT — строка `header.payload.signature`. Header и payload — просто base64url-JSON, их читает кто угодно, поэтому в payload нет секретов. Подпись — HMAC-SHA256 от `header.payload` с серверным секретом: без секрета нельзя ни подделать токен, ни поменять в нём `sub`. Сервер ничего не хранит про access — проверки подписи и `exp` достаточно (stateless). Refresh живёт долго, поэтому его можно отозвать: у него есть `jti`, и сервер помнит, какие `jti` ещё действительны (2.2).

Модуль `server/token/` — единственная точка, где проект знает о библиотеке (`hono/jwt`, D-89). Наружу он отдаёт четыре функции «подписать/проверить», а остальной код не знает ни про алгоритм, ни про формат payload.

### Файлы

```
shared/auth.ts
shared/index.ts                       # + экспорт типов
server/token/
  constants.ts                        # сроки жизни
  secret.ts                           # JWT_SECRET или случайный
  token.ts  token.test.ts             # sign/verify
  index.ts                            # только то, что берут снаружи
  utils/parseTtl/  parseTtl.ts  parseTtl.test.ts  index.ts
```

### 1. Контракт `shared/auth.ts`

**Уже сделано** (D-95): файл и экспорт из `shared/index.ts` в коде, таблица ручек — `docs/ai/auth.md`, «Контракт». Коротко:

```ts
export interface User { email: string }                     // only a signed-in user
export interface TokenPair { accessToken: string; refreshToken: string }
export interface LoginRequest { email: string }
export type LoginResponse = TokenPair & { user: User };
export interface RefreshRequest { refreshToken: string }
export type RefreshResponse = TokenPair;
export type LogoutRequest = RefreshRequest;
export interface LogoutResponse { ok: true }
export interface Session { user: User | null }              // a guest is { user: null }
```

Почему так: `User` и `TokenPair` — общие сущности, формы ответов — у каждой ручки свои. Гость — явный `null`, а не `User` без полей: забытое поле ловит `tsc`. В подшаге 2.1 остаётся только модуль токенов.

### 2. `utils/parseTtl` и `constants.ts`

`parseTtl(value: string | undefined, fallback: number): number` — чистая функция: `Number(value)`; если строка пустая, результат не целое число или ≤ 0 → `fallback`. Пустую строку проверить отдельно: `Number('') === 0`.

```ts
// server/token/constants.ts
export const ACCESS_TOKEN_TTL_SECONDS = parseTtl(process.env.ACCESS_TOKEN_TTL_SECONDS, 15 * 60);
export const REFRESH_TOKEN_TTL_SECONDS = 5 * 24 * 60 * 60;
```

Тесты `parseTtl`: `undefined`, `''`, `'abc'`, `'0'`, `'-5'`, `'1.5'` → fallback; `'20'` → 20.

### 3. `secret.ts`

```ts
// Read once at start. No secret → a random one: tests and the first run work,
// but every restart signs everyone out (auth.md, D-93).
export const JWT_SECRET = process.env.JWT_SECRET || createRandomSecret();
```

`createRandomSecret()` — `randomBytes(48).toString('base64url')` из `node:crypto` и один `console.warn('JWT_SECRET is not set: …')`.

Чтобы предупреждение не сыпалось в каждом прогоне тестов, задай секрет для серверного проекта Vitest в `vite.config.ts`: `test: { name: 'server', …, env: { JWT_SECRET: 'test-secret' } }`. Это не секрет, а значение для тестов.

### 4. `token.ts`

```ts
import { sign, verify } from 'hono/jwt';

type TokenType = 'access' | 'refresh';
const ALG = 'HS256';
```

- `signAccessToken(email, now = Date.now())` → `sign({ sub: email, type: 'access', exp: toSeconds(now) + ACCESS_TOKEN_TTL_SECONDS }, JWT_SECRET, ALG)`.
- `signRefreshToken(email, jti, now = Date.now())` — то же с `type: 'refresh'`, `jti` и сроком refresh.
- `verifyAccessToken(token): Promise<string | null>` и `verifyRefreshToken(token): Promise<{ email: string; jti: string } | null>` — через общий приватный `readPayload(token, type)`:

```ts
async function readPayload(token: string, type: TokenType): Promise<JWTPayload | null> {
  try {
    const payload = await verify(token, JWT_SECRET, ALG);
    return payload.type === type ? payload : null;
  } catch {
    return null; // forged, expired, malformed: for the caller it is all "no user"
  }
}
```

Затем проверь типы полей: `typeof payload.sub === 'string' && payload.sub !== ''` (и то же для `jti`). `JWTPayload` в Hono — `{ [key: string]: unknown, exp?, … }`, поэтому без проверки TypeScript не даст вернуть `sub` как `string`.

Подводные камни:
- `exp` — в **секундах**, `Date.now()` — в миллисекундах: `Math.floor(now / 1000)`. Ошибка тут даёт токены «на 50 000 лет».
- Алгоритм в `verify` передавай явно. Иначе атакующий может прислать токен с `alg: none` или с другим алгоритмом; Hono 4 требует третий аргумент, и это правильно.
- `type` проверяем обязательно: без него refresh-токен (живёт 5 дней) подошёл бы как access в `Authorization`, и смысл короткого access пропал бы.
- Наружу ошибки библиотеки не выпускаем: верхние слои не должны знать про `JwtTokenExpired` (D-89).

`index.ts`: `signAccessToken`, `signRefreshToken`, `verifyAccessToken`, `verifyRefreshToken`, `REFRESH_TOKEN_TTL_SECONDS`.

### 5. Тесты `token.test.ts`

`beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(START); })`, `afterEach(() => vi.useRealTimers())`. Подделываем только `Date`: `verify` асинхронный (WebCrypto), и подменённые таймеры ему не нужны.

| Кейс | Ожидание |
|---|---|
| `verifyAccessToken(await signAccessToken('a@b.co'))` | `'a@b.co'` |
| `verifyRefreshToken(await signRefreshToken('a@b.co', 'j1'))` | `{ email: 'a@b.co', jti: 'j1' }` |
| refresh в `verifyAccessToken`, access в `verifyRefreshToken` | `null` |
| в токене поменяли один символ payload (подменили `sub`) | `null` |
| токен подписан `sign(payload, 'other-secret', 'HS256')` | `null` |
| `setSystemTime(START + 15 мин + 1 с)` | access `null`, refresh ещё валиден |
| `setSystemTime(START + 5 дней + 1 с)` | refresh `null` |
| `''`, `'garbage'`, `'a.b.c'` | `null` |

Прямой импорт `hono/jwt` в тесте внутри `server/token/` ESLint разрешает: это та же папка.

**Готово, когда:** `pnpm check` зелёный, `hono/jwt` встречается только в `server/token/`.

---

## 2.2a. Хранилище refresh-токенов

### Зачем

Access не отзывается — он просто быстро истекает. Refresh живёт 5 дней, и logout должен уметь его убить. Поэтому сервер помнит действующие `jti`: refresh принимается, только если подпись верна **и** его `jti` ещё в хранилище.

**Ротация:** каждый `/refresh` удаляет старый `jti` и записывает новый. Если refresh украли и злоумышленник им воспользовался, у владельца следующий refresh вернёт 401 — утечка становится заметной, и украденный токен одноразовый. Отсюда главная операция — `take`: прочитать и удалить за один шаг, чтобы два параллельных запроса с одним токеном не получили две пары.

### Файлы

```
server/entities/refreshTokens/  refreshTokens.ts  refreshTokens.test.ts  index.ts
```

### Код

```ts
// Entity: refresh tokens that are still alive (D-88). Storage only: the rules live in tasks.
export type Jti = string;
export type UserId = string;

interface RefreshTokenEntry { userId: UserId; expiresAt: number } // ms, like Date.now()

// Memory guard: logins with no logout pile up, so the oldest entry goes once the cap is hit.
export const MAX_REFRESH_TOKENS = 10_000;

const refreshTokens: Map<Jti, RefreshTokenEntry> = new Map();
```

- `putRefreshToken(jti, userId, expiresAt)` — `set`, затем при `size > MAX` удалить `keys().next().value` (как `setCacheEntry` в `entities/cache`).
- `takeRefreshToken(jti, now = Date.now()): UserId | null` — `get`, **всегда** `delete`, затем `entry && entry.expiresAt > now ? entry.userId : null`.
- `deleteRefreshToken(jti)`, `resetRefreshTokens()` (для тестов).

Сущность хранит, но не решает: проверка «совпадает ли email в токене» — в таске (2.3).

### Тесты

- put → take даёт userId; второй take → `null`;
- истёкшая запись → `null` и после этого удалена;
- лимит: подменять константу неудобно, поэтому положи `MAX + 1` записей в цикле и проверь, что первой нет, а последняя есть;
- `deleteRefreshToken` несуществующего `jti` не бросает.

---

## 2.2b. Переименование владельца избранного

Механическая правка без изменения поведения — отдельный коммит (`git.md`), чтобы ревьюер его пролистал.

- `entities/favorites`: `ClientId` → `UserId`, параметры и комментарии («browser» → «user»).
- Таски `addToFavorites`, `getFavorites`, `removeFromFavorites`, `searchShows`: `clientId` → `userId`, `MAX_FAVORITES_PER_CLIENT` → `MAX_FAVORITES_PER_USER`, текст `LimitError`: `A user keeps at most …`.
- Их тесты — те же замены.
- **Не трогать** `routes/` и `src/`: роут пока передаёт `c.get('clientId')` в поле `userId` — это `string`, компилируется. Переедет в 2.4.

Каждая сущность объявляет свой `UserId = string`: сущности не импортируют друг друга.

---

## 2.3. Ошибки и таски входа

### Зачем

Таска — сценарий («войти», «обновить сессию», «выйти») без HTTP: принимает данные, вызывает токены и сущности, бросает доменные ошибки. Что ошибка значит в HTTP, решает только `handleError` (`backend.md`). Поэтому таски тестируются без Hono.

### 1. Ошибки

`server/error.ts`:

```ts
// The input is not what the contract says: a bad email, no refresh token in the body.
export class ValidationError extends Error { override name = 'ValidationError'; }
// No valid token: signed out, expired, revoked or forged.
export class UnauthorizedError extends Error { override name = 'UnauthorizedError'; }
```

`handleError`: `ValidationError` → 400, `UnauthorizedError` → 401, оба с `{ error: message }`. В `handleError.test.ts` — два новых кейса по образцу `LimitError`.

### 2. `tasks/login/utils/normalizeEmail/`

`normalizeEmail(value: unknown): string`:
1. не строка → `ValidationError`;
2. `trim()`, `toLowerCase()`;
3. длина > 254 → ошибка (ограничение длины адреса в SMTP);
4. `!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)` → ошибка.

Нижний регистр — потому что email и есть id пользователя: `Alice@Mail.com` и `alice@mail.com` должны попасть в одно избранное. Строгую валидацию по RFC не делаем: она огромна и всё равно не доказывает, что ящик существует.

Тесты: `' Alice@Mail.COM '` → `'alice@mail.com'`; `''`, `'alice'`, `'alice@'`, `'@mail.com'`, `'a b@c.d'`, `'a@b'`, 255 символов, `42`, `undefined` → `ValidationError`.

### 3. `tasks/issueTokens/`

```ts
export async function issueTokens(userId: UserId, now = Date.now()): Promise<TokenPair> {
  const jti = crypto.randomUUID();
  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken(userId, now),
    signRefreshToken(userId, jti, now),
  ]);
  putRefreshToken(jti, userId, now + REFRESH_TOKEN_TTL_SECONDS * 1000);
  return { accessToken, refreshToken };
}
```

Своя таска, а не утилита `login`: её используют и `login`, и `refreshSession` (`backend.md`: нужен двум — отдельная таска). Тест: оба токена проверяются функциями `verify*`, `jti` из refresh лежит в хранилище, два вызова дают разные `jti`.

### 4. `tasks/login/`

`login(rawEmail: unknown): Promise<LoginResponse>` — `normalizeEmail` → `issueTokens(email)` → `{ ...pair, user: { email } }`. Пользователя не создаём: «первый вход и есть регистрация», а избранное появляется при первом добавлении.

### 5. `tasks/refreshSession/`

```ts
export async function refreshSession(refreshToken: string): Promise<TokenPair> {
  const token = await verifyRefreshToken(refreshToken);       // signature, type, exp
  const userId = token === null ? null : takeRefreshToken(token.jti); // revoked? one use only
  if (token === null || userId !== token.email) {
    throw new UnauthorizedError('Session expired');
  }
  return issueTokens(userId);
}
```

Порядок важен: сначала дешёвая проверка подписи (мусор не трогает хранилище), потом `take`. Сравнение `userId` с `email` из токена — защита от ошибки в хранилище, почти бесплатная.

### 6. `tasks/logout/`

`logout(refreshToken: string): Promise<void>` — `verifyRefreshToken`; не `null` → `deleteRefreshToken(jti)`; иначе ничего. Logout не бросает: клиент всё равно сотрёт токены, а «выйти, уже выйдя» — не ошибка (идемпотентность).

### 7. Тесты тасок

`beforeEach(resetRefreshTokens)`. Каждая таска — свой файл:

- `login`: нормализованный email в ответе и в `verifyAccessToken`; неверный email → `rejects.toThrow(ValidationError)`.
- `refreshSession`: новая пара отличается от старой; старый refresh второй раз → `UnauthorizedError`; access вместо refresh → `UnauthorizedError`; после `logout` → `UnauthorizedError`; истёкший (fake timers, +5 дней) → `UnauthorizedError`.
- `logout`: после него refresh не работает; второй вызов и `'garbage'` не бросают.

ESLint запрещает `hono` в тасках — только функции `#server/token/index.ts`.

---

## 2.4. HTTP: пользователь в контексте, `/api/auth`, избранное

### Зачем

Транспортный слой переводит HTTP в вызовы тасок: достаёт токен из заголовка, тело из запроса, кладёт `userId` в контекст Hono. Как устроен токен, он не знает — только вызывает `verifyAccessToken`.

### 1. `routes/utils/user/` (вместо `utils/clientId/`)

```ts
export interface AppEnv { Variables: { userId: string | null } }

// On every request, after CORS: a preflight carries no token and needs none.
// No token or a bad one is a guest, not an error: search works for everyone (D-92).
export const readUser = createMiddleware<AppEnv>(async (c, next) => {
  const header = c.req.header('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  c.set('userId', token === '' ? null : await verifyAccessToken(token));
  await next();
});

export function requireUser(c: Context<AppEnv>): string {
  const userId = c.get('userId') ?? null;
  if (userId === null) throw new UnauthorizedError('Sign in required');
  return userId;
}
```

Почему 401 для невалидного токена, а не тихий гость на избранном: клиент по 401 делает refresh (шаг 3). Если бы сервер ответил 200 с пустым списком, клиент никогда не узнал бы, что access истёк.

Тест — переделанный `clientId.test.ts`: мини-приложение `/read` и `/require`; валидный Bearer → email; без заголовка, `Basic …`, `Bearer `, поддельный, refresh вместо access → `null`; `/require` гостя → 401.

Папку `routes/utils/clientId/` удалить.

### 2. `routes/auth/`

```ts
export const auth = new Hono<AppEnv>();

// A broken JSON body is the client's mistake (400), not a crash (500).
const readBody = async (c: Context): Promise<Record<string, unknown>> =>
  (await c.req.json().catch(() => null)) ?? {};

function readRefreshToken(body: Record<string, unknown>): string {
  const { refreshToken } = body;
  if (typeof refreshToken !== 'string' || refreshToken === '') {
    throw new ValidationError('Body must have a refreshToken');
  }
  return refreshToken;
}
```

| Ручка | Тело | Ответ |
|---|---|---|
| `POST /login` | `{ email }` | `LoginResponse`; плохой email → 400 |
| `POST /refresh` | `{ refreshToken }` | `TokenPair`; нет поля → 400, невалидный/отозванный → 401 |
| `POST /logout` | `{ refreshToken }` | `{ ok: true }`; нет поля → 400 |
| `GET /session` | — | `Session`: `userId === null ? { user: null } : { user: { email: userId } }`, всегда 200 |

`/session` всегда 200, потому что «я гость» — нормальный ответ, а не ошибка. Клиент кладёт его в кеш Query (D-91).

Если `readBody` не помещается в лимит `auth.ts` — `routes/auth/utils/readBody/`.

### 3. Избранное и поиск

- `routes/favorites`: `requireClientId(c)` → `requireUser(c)`, тип `AppEnv` — из `../utils/user/index.ts`.
- `routes/shows`: `const userId = c.get('userId')` → `searchShows({ …, userId })`.

### 4. `app.ts`

```ts
cors({
  origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  allowHeaders: ['Content-Type', 'Authorization'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE'],
  maxAge: 600,
}),
app.use('/*', readUser);
app.route('/auth', auth);
```

`Authorization` в `allowHeaders` обязателен: на Pages фронт и API на разных origin, и без него браузер не пропустит preflight. Локально Vite проксирует `/api`, и эту ошибку не увидишь — она всплывёт только после деплоя.

Проверка: `grep -rn "X-Client-Id\|clientId" server` — пусто.

### 5. Тесты через `app.request()`

Общий помощник в тесте:

```ts
const signIn = async (email: string): Promise<LoginResponse> =>
  json(app.request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  }));
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
```

`beforeEach`: `resetCache`, `resetFavorites`, `resetRefreshTokens`, мок `fetch` (как сейчас в `favorites.test.ts`).

`routes/favorites/favorites.test.ts` — заменить `X-Client-Id` на Bearer:
- GET/PUT/DELETE без токена и с `Bearer garbage` → 401;
- Alice добавила шоу 1 → у Bob список пуст, в поиске у Bob `isFavorite: false`;
- остальные существующие кейсы (идемпотентность, 404, лимит) — с токеном Alice.

`routes/auth/auth.test.ts`:
- login → 200, `user.email` нормализован; `/session` с access → `{ user: { email } }`, без токена → `{ user: null }`;
- неверный email и тело `'{oops'` → 400;
- refresh → новая пара; тем же refresh второй раз → 401;
- logout → `{ ok: true }`; refresh после logout → 401; logout без тела → 400;
- **сквозной сценарий:** Alice входит, добавляет шоу 1, logout, входит как `ALICE@mail.com` → в `/favorites` шоу 1.

`server/app.test.ts` — preflight `OPTIONS /api/favorites` с `Access-Control-Request-Headers: authorization` → в ответе `Access-Control-Allow-Headers` содержит `Authorization`.

---

## 2.5. Проверка шага

1. `pnpm check` — зелёный.
2. Руками (`pnpm dev:server`, PowerShell):

```powershell
$r = Invoke-RestMethod -Method Post http://localhost:3001/api/auth/login -ContentType 'application/json' -Body '{"email":"A@b.co"}'
```

```powershell
Invoke-RestMethod http://localhost:3001/api/auth/session -Headers @{ Authorization = "Bearer $($r.accessToken)" }
```

```powershell
Invoke-RestMethod -Method Put http://localhost:3001/api/favorites/1 -Headers @{ Authorization = "Bearer $($r.accessToken)" }
```

Ожидание: пара токенов и `user.email: a@b.co`; сессия `{ user: { email: a@b.co } }`; `isFavorite: true`. Тот же `PUT` без заголовка → 401.

3. Можно вставить access-токен в jwt.io и посмотреть payload: `sub`, `type`, `exp` в секундах — и убедиться, что секрета там нет. Это безопасно только для локального секрета, токены с VM туда не вставлять.
4. Фронт сейчас получает 401 на избранное — это ожидаемо до шага 3.
5. Skill `arch-review` по `server/`.

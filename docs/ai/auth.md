# Авторизация

Неделя 3, ДЗ-3 (D-88…D-93). Вход по одному email, без пароля и регистрации: первый вход с новым email и есть регистрация. Избранное хранится у пользователя (email), а не у браузера.

## Токены (D-88)

JWT HS256, payload: `sub` (email), `type`, `exp`; у refresh ещё `jti`. Ничего секретного в payload не кладём.

| | Access | Refresh |
|---|---|---|
| Срок | 15 минут (`ACCESS_TOKEN_TTL_SECONDS`) | 5 дней |
| Куда идёт | `Authorization: Bearer` в каждый `/api/*` | только тело `POST /api/auth/refresh` и `/logout` |
| Проверка | подпись и `type` | подпись, `type` и `jti` в `entities/refreshTokens` |

- **Ротация:** `/refresh` удаляет старый `jti` и выдаёт новую пару; повторный refresh → 401.
- **Logout** удаляет `jti`; клиент стирает обе части пары.
- Рестарт сервера очищает `jti` и избранное: пользователь — гость, когда истечёт access.

## Кто что знает

| Слой | Делает | Не знает |
|---|---|---|
| `server/token/` | подпись и проверка, `type`, срок; единственный импорт `hono/jwt` (D-89) | HTTP, хранилища |
| `server/entities/refreshTokens/` | `jti → userId` живых refresh-токенов; срок — только в `exp` токена (D-96) | токены, подписи, сроки |
| `server/tasks/` `login`, `refreshSession`, `logout`, `issueTokens` | сценарий: email → пара, ротация, отзыв | Hono, заголовки, статусы |
| `server/routes/auth/`, `routes/middleware/user/` | заголовок `Authorization`, тело, `userId` в контексте, 401 | как устроен токен |
| `shared/auth.ts` | контракт `/api/auth/*` | — |
| `src/api` | хранит пару в `localStorage`, шлёт Bearer, сам делает refresh и повтор | React, таски, экраны |
| `src/logic/tasks/` `login`, `logout` | вызвать `@/api`, обновить кеш сессии и данных | токены, навигацию, тексты |
| презентеры | охрана страниц, переходы, тексты, фокус | токены, HTTP |

## Контракт `/api/auth` (D-95)

Типы — `shared/auth.ts`, наружу через `#shared`.

| Ручка | Тело | Ответ | Ошибки |
|---|---|---|---|
| `POST /login` | `LoginRequest { email }` | `LoginResponse = TokenPair & { user: User }` | 400 — неверный email |
| `POST /refresh` | `RefreshRequest { refreshToken }` | `RefreshResponse = TokenPair` | 400 — нет поля; 401 — отозван, истёк, подделан |
| `POST /logout` | `LogoutRequest` | `LogoutResponse { ok: true }` | 400 — нет поля; плохой токен — не ошибка |
| `GET /session` | — | `Session { user: User \| null }` | 401 — токен прислан, но истёк или подделан (D-98); без токена — 200 с `user: null` |

- **`User { email }` — только вошедший**, поле обязательное. Гость — `user: null` в `Session`, а не `User` без полей. Почему: явный `null` проверяет компилятор, а пропавшее опциональное поле молча превращается в гостя.
- **Общее — сущности, а не ответы ручек.** `User` и `TokenPair` переиспользуются, формы ответов — свои у каждой ручки. Почему: новое поле сессии не должно менять ответ входа.
- `LoginRequest` — отдельный тип, не алиас `User`: это ввод формы, у него могут появиться свои поля.

```ts
// ❌ гость и пользователь в одном типе, ответ входа может прийти без email
export interface User { credentials?: { email: string } }
export type LoginResponse = TokenPair & User;
```

## Сервер

- **`hono/jwt` — только в `server/token/`** (D-89). Таски и `readUser` вызывают его функции: `signAccessToken`, `signRefreshToken`, `verifyAccessToken`, `verifyRefreshToken`. Почему: библиотека за одним модулем, замена на `jose` — правка одной папки (`boundaries.md`).

```ts
// ✅ server/tasks/issueTokens/issueTokens.ts
import { signAccessToken, signRefreshToken } from '#server/token/index.ts';
```

❌ `import { sign } from 'hono/jwt'` в таске или роуте — ESLint.

- **`readUser`** (`routes/middleware/user/`) подключён в `app.ts` после CORS к `/auth/session`, `/shows/*` и `/favorites/*` (D-98): нет заголовка `Authorization` → гость (`userId: null`); валидный access → `c.set('userId', email)`; любой другой заголовок (истёк, подделан, refresh вместо access, не Bearer) → 401. Поиск работает и для гостя без токена (`isFavorite: false`). Ручки, которым нужен пользователь, берут его через `requireUser(c)` → 401. `login`, `refresh`, `logout` заголовок не читают: с истёкшим access должно быть можно обновить сессию и выйти.
- **Почему плохой токен — 401, а не гость.** Клиент узнаёт, что access истёк, только по 401 (`http` делает refresh и повтор). Ответ 200 «гость» не даёт ему повода обновиться: после перезагрузки сессия пропала бы, а в поиске у вошедшего исчезли бы звёзды.

```ts
// ✅ server/app.ts: только там, где важен пользователь
app.use('/shows/*', readUser);

// ❌ app.use('/*', readUser) — login, refresh и logout ответят 401 на просроченный access
```
- **Email** нормализует таска `login` (`utils/normalizeEmail`): trim, нижний регистр, формат, ≤254 символов. Неверный → `ValidationError` → 400. Один email — один пользователь в любом регистре.
- Ошибки — доменные (`server/error.ts`): `ValidationError` → 400, `UnauthorizedError` → 401 (`handleError`).

## Секрет (D-93)

- `JWT_SECRET` — переменная окружения. Локально — `.env` в корне (в `.gitignore`, читает `dev:server` через `--env-file-if-exists`), на VM — `/etc/tv-shows-api.env` (`EnvironmentFile` в systemd; деплой его не трогает). Шаблон — `.env.example`.
- Нет секрета — сервер создаёт случайный и пишет `console.warn`: тесты и первый запуск работают, но вход не переживёт рестарт.
- ❌ Секрет в git, в коде, в переменной `VITE_*` (Vite вшивает их в бандл фронта).

## Клиент

- **Токены знает только `@/api`** (`core/authTokens/`, D-88). Наружу — `login`, `logout`, `authQueries`, вопросы `isInvalidEmailError`, `isUnauthorizedError`. `localStorage` вне `src/api/core/` запрещён ESLint.
- **Refresh — внутри `http`.** 401 у запроса с access → один общий `refreshTokens()` на все упавшие запросы → один повтор. Сервер отклонил refresh (400, 401) → токены стёрты, `queryClient` инвалидирует сессию, повтор уходит без токена: гостю поиск ответит 200, избранное — 401. Сеть или 5xx → токены остаются, повтора нет, наружу уходит исходная 401. Таска и презентер про refresh не знают.
- **Вкладки обновляют токены по очереди** (D-104): refresh идёт под `navigator.locks`. Дождавшись очереди, вкладка сверяет пару в `localStorage`: её уже сменили или стёрли — запрос не нужен. Почему: refresh-токен одноразовый, и 401 второй вкладки стирал вход у обеих. Нет Web Locks (http без localhost) — вкладки не согласованы.
- **Кто вошёл — кеш Query, а не стор** (D-91): `useQuery(authQueries.session())` в общем хуке `@/logic/hooks/useSession` → `{ user, isSignedIn, isGuest, isFailed, isLoading, retry }`. Это серверные данные: сервер решает, валиден ли токен. «Гость» (`isGuest`: сервер ответил `user: null`) и «ещё не знаем» (`isLoading`, `isFailed`) — разные вещи: по `!isSignedIn` никого никуда не уводим (D-103).
- **Вход и выход — таски** `login`, `logout`: записать сессию в кеш (`{ user }` из ответа входа или `{ user: null }`), удалить `favoriteQueries.all()`, инвалидировать `showQueries.all()` — флаги `isFavorite` у каждого пользователя свои. Таска не бросает (D-86): `login` → `{ error: 'invalidEmail' | 'failed' | null }`.
- **Запрос, которому нужен вход, выключен у гостя** параметром фабрики: `favoriteQueries.list({ enabled: isSignedIn })` (`data-fetching.md`).

## Гость (D-92)

- Ищет и смотрит; добавлять в избранное не может.
- **Охрана — в презентере**, хуком `useRequireSignIn(redirect)`: гостя — на `/login?redirect=…` с `replace`. Не в таске (навигация, D-57) и не в `beforeLoad` роутера (роутер не знает про `@/api`, D-72).
- Звезда у гостя видна и ведёт на вход с возвратом к той же выдаче; таска не вызывается. Ссылка «Favorites» в шапке — только у вошедшего, у гостя — «Sign in».
- После входа презентер `useLogin` переходит на `redirect` (или `/`) с `replace`. `redirect` — только внутренний путь: начинается с `/` и не с `//` (`routing.md`).

## Автопроверка

ESLint: `hono/jwt` вне `server/token/`, `hono` в тасках и сущностях, `localStorage`/`sessionStorage` вне `src/api/core/`. Остальное — чек-лист `arch-review`.

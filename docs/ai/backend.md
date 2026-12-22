# Backend

Свой сервер в `server/` (D-58): прокси к TVmaze с кешем, поиск с пагинацией и фильтром по жанрам, вход по email, избранное пользователя. Данные хранятся в памяти процесса, базы нет. Тот же Simple Architecture: тонкий транспорт, бизнес-логика в тасках.

## Стек

- **Node 24, TypeScript без сборки**: Node сам снимает типы (type stripping). Отсюда ограничения: импорты с расширением `.ts`, `import type` для типов, только стираемый синтаксис (`erasableSyntaxOnly`: без `enum`, `namespace`, parameter properties).
- **Импорты (D-63)**: из другой папки — алиасы `#server/*` и `#shared` (поле `"imports"` в `package.json`), рядом — `./` и один `../`. Цепочки `../../`, `@/`, `@shared`, `@server` запрещены. Почему: Node понимает только `"imports"`, а `paths` из tsconfig и алиасы Vite не читает — с ними сервер упадёт при запуске.

```ts
// ✅ server/tasks/fetchWithCache/fetchWithCache.ts
import { requestTvMaze } from '#server/tvmaze/request.ts'; // другая папка — алиас
import { getOrLoad } from '../getOrLoad/index.ts'; // соседняя таска — один ../

// ✅ server/tvmaze/mapShow.ts
import type { Show, ShowStatus } from '#shared';
import { stripHtml } from './utils/stripHtml/index.ts'; // внутри своей папки — ./
```

❌ `import { requestTvMaze } from '@server/tvmaze/request.ts'` — tsc и Node такой модуль не найдут.
- **Hono** + `@hono/node-server`. Hono как HTTP-фреймворк держим только в `server/app.ts` и `server/routes/`: таски о нём не знают, фреймворк заменяется переписыванием одного слоя. Помощник `hono/jwt` — только в `server/token/`, остальные зовут его функции (`auth.md`, D-89).
- Тесты — тот же Vitest; роуты тестируются через `app.request()` без запуска порта.

## Структура и слои

```
server/
  main.ts                 # запуск: serve(app, PORT)
  app.ts                  # Hono app: cors → readUser, подключение роутов, обработка ошибок
  routes/                 # транспорт («презентер» сервера): разобрать запрос → вызвать таску → ответ и статус
    shows/  favorites/  auth/   # роут — папка: shows.ts, shows.test.ts, index.ts (D-67)
    utils/handleError/    # доменная ошибка → HTTP-статус, подключается в app.ts через app.onError
    middleware/user/      # readUser (Bearer access → c.get('userId')), requireUser → 401 (auth.md)
  tasks/                  # бизнес-логика: обычные функции, без Hono (tasks.md); раскладка — ниже (D-65)
    searchShows/          # searchShows.ts + utils/{filterByGenre,countGenres,paginate}/
    getOrLoad/            # механика кеша: свежая запись или load → запомнить (не знает про TVmaze)
    fetchWithCache/       # правило ДЗ: запрос к TVmaze не чаще раза в 5 минут (getOrLoad + requestTvMaze)
    addToFavorites/  removeFromFavorites/  getFavorites/
    login/  refreshSession/  logout/  issueTokens/   # вход, ротация refresh, выход (auth.md)
  entities/               # хранилища в памяти (Entity): данные + функции их изменения
    cache/                # cache.ts: const cache = new Map<string, CacheEntry>() (D-64)
    favorites/            # favorites.ts: const favorite = new Map<UserId, Map<ShowId, Show>>() (D-69, D-90)
    refreshTokens/        # jti → userId: живые refresh-токены (D-88, D-96)
  token/                  # подпись и проверка JWT, единственный импорт hono/jwt (D-89)
  tvmaze/                 # клиент внешнего API: request, types, mapShow (D-66)
    utils/stripHtml/      # внутренние чистые помощники клиента — по папкам, как шаги таски
shared/                   # контракт API: только типы (Show, ShowsPage, FavoritesList, LoginResponse…)
```

### Раскладка `tasks/` (D-65)

- **Таска — папка** `tasks/<taskName>/`: `<taskName>.ts`, `<taskName>.test.ts`, `index.ts` (только реэкспорт). Других файлов в корне таски нет.
- **Шаг таски — чистая функция в своей папке** `tasks/<taskName>/utils/<utilName>/`: `<utilName>.ts`, `<utilName>.test.ts`, `index.ts`. Нужен одной таске — живёт внутри неё; нужен двум — отдельная таска (`getOrLoad`, `issueTokens`).
- Снаружи таску и шаг импортируют через `index.ts`: `'../fetchWithCache/index.ts'`, `'./utils/paginate/index.ts'`. `index.ts` поимённо перечисляет только то, что импортируют снаружи, без `export *` (`structure.md`, D-74).
- **Почему:** папка — граница единицы кода. Файл, тест и вход лежат вместе, открыв `tasks/`, видишь список use case'ов, а шаги таски видны как её внутренность. Так же устроены `src/logic/tasks/<name>/` и `src/logic/hooks/<name>/` на фронте. На фронте `logic/utils/` остаётся плоским (D-55): правило только для `server/`.

```
// ✅ server/tasks/searchShows/
searchShows.ts  searchShows.test.ts  index.ts
utils/paginate/  paginate.ts  paginate.test.ts  index.ts
```

В `server/tvmaze/` и `server/token/` так же (D-66): в корне — то, что берут снаружи (`request`, `mapShow`, `types`, `constants`); внутренний чистый помощник — `<module>/utils/<name>/`. Маппер — не утилита: это вход слоя, которым таски переводят DTO в `Show`.

В `server/entities/` тоже (D-70): сущность — папка `entities/<name>/` (`<name>.ts`, `<name>.test.ts`, `index.ts`), таски импортируют её через `index.ts`: `'#server/entities/favorites/index.ts'`.

В `server/routes/` тоже (D-67): роут — папка `routes/<name>/` (`<name>.ts`, `<name>.test.ts`, `index.ts`), middleware вместе с тем, что читает положенное им в контекст, — `routes/middleware/<name>/` (`middleware/user/`: `AppEnv`, `readUser`, `requireUser`), остальные общие помощники транспорта — `routes/utils/<name>/` (`utils/handleError/`). Снаружи всё берётся через `index.ts`. Почему: middleware — шаг конвейера запроса, а не утилита (D-97).

❌ `server/routes/utils/user/` — middleware среди помощников.

❌ `server/tasks/searchShows/paginate.ts` рядом с таской, ❌ `server/tasks/getOrLoad.ts` файлом в корне `tasks/`, ❌ `server/entities/cache.ts` файлом. Таски и сущности проверяет `pnpm check:arch`.

Зависимости только вниз: `routes → tasks → entities, tvmaze, token`. Роут не ходит в `entities` и `tvmaze` напрямую; `readUser` зовёт `token` — это проверка заголовка, а не данные. Таска не импортирует Hono и не знает про HTTP-статусы.

Пример тонкого роута — `server/routes/favorites/favorites.ts`, раздел «Избранное и пользователь» ниже.

❌ Фильтрация, пагинация, проверка кеша или обращение к `favorite` прямо в обработчике роута.

## Контракт API

- Все ответы JSON, префикс `/api`. Типы ответа описаны в `shared/` и импортируются и сервером, и фронтом (`#shared` и там, и там, D-63). Контракт меняется только вместе с типом в `shared/`.
- Модель в ответе — доменная (`Show`), без UI-строк (D-53): сырые ответы TVmaze наружу не уходят, их переводит `server/tvmaze/mapShow.ts`.
- Ошибки: `{ error: string }` со статусом. 400 — неверный запрос (пустой `q`, кривой id, неверный email), 401 — нет пользователя (нет или истёк access, refresh не принят), 404 — шоу нет в TVmaze, 409 — сработал лимит памяти (`LimitError`, D-69), 413 — тело `POST /api/auth/*` больше 4 КБ (`bodyLimit` в роуте: ручки открыты без входа), 502 — TVmaze недоступен. Текст ошибки — для разработчика, пользователю его не показывают.
- Ошибку в статус переводит только `handleError` (`server/routes/utils/handleError/`, подключён в `app.ts` через `app.onError`): `ValidationError` → 400, `UnauthorizedError` → 401, `NotFoundError` → 404, `LimitError` → 409, `UpstreamError` → 502 и `console.error` (причина сбоя — в `cause`), `HTTPException` → его статус, остальное → 500 с общим текстом и `console.error`. Нижние слои бросают доменные ошибки из `server/error.ts` (без Hono), роуты и таски не ловят их ради статуса.
- Пишущие методы идемпотентны: `PUT /api/favorites/:id` повторно не дублирует, `DELETE` отсутствующего не падает, `POST /api/auth/logout` с уже отозванным refresh не падает.

## Кеш (Entity `cache`)

- Хранилище — `Map` (D-64), лимит `MAX_CACHE_ENTRIES` (500): при переполнении вытесняется самая старая запись. Удаления по таймеру нет: протухшая запись лежит, пока её не перезапишут или не вытеснят.
- Ключ — источник и путь запроса: `tvmaze:/search/shows?q=murder`. Префикс источника — потому что кеш общий (`getOrLoad`), а ключи разных источников не должны пересекаться. Запись: `{ data, expiresAt }`.
- Слои: Entity `cache.ts` только хранит; `tasks/getOrLoad/` — механика «свежая запись или загрузить»; `tasks/fetchWithCache/` — правило ДЗ (TVmaze, 5 минут). Кешируются ответы TVmaze, а не наши ответы клиенту: в них `isFavorite` свой у каждого пользователя.
- Свежая запись → ответ из кеша без сети. Нет записи или протухла → `load` и перезапись. Ошибка `load` не кешируется. Параллельные вызовы с одним ключом ждут один общий `load`.
- Время передаётся параметром (`now = Date.now()`), чтобы тесты не ждали 5 минут.

## Избранное и пользователь (D-90)

- Пользователь — email из access-токена (`auth.md`). `readUser` кладёт его в контекст (`c.get('userId')`). Гость — запрос **без** заголовка `Authorization`: `null`. Заголовок с плохим токеном — не гость, а 401 (D-98, `auth.md`).
- Ручки избранного берут пользователя через `requireUser(c)`: при `null` он бросает `UnauthorizedError` → 401. Поиск работает и для гостя без токена, просто все `isFavorite: false`.
- `readUser` подключается в `app.ts` по путям (`/auth/session`, `/shows/*`, `/favorites/*`), а не на `/*`. Новая ручка, которой важен пользователь, добавляет свою строку. Почему: `login`, `refresh` и `logout` не должны падать на просроченном access.
- **Хранилище — `Map`**, как кеш (D-64, D-69): `Map<UserId, Map<ShowId, Show>>` в `entities/favorites/`, `UserId` — email в нижнем регистре. Снаружи — только функции (`listFavorites`, `isFavorite`, `countFavorites`, `putFavorite`, `deleteFavorite`, `resetFavorites`). Пользователь без единого шоу удаляется из `Map`. Вышел и вошёл тем же email — список на месте; рестарт сервера стирает всё.
- **Список — в порядке добавления, старые сверху**: `Map` помнит этот порядок, `listFavorites` отдаёт его как есть. Повторный `PUT` шоу не переставляет.
- **Шоу берётся из TVmaze по id** через `fetchWithCache('/shows/:id')` и `mapShow`, а не из тела запроса: клиент не может сохранить выдуманное шоу.
- **Лимит — 200 шоу на пользователя** (`MAX_FAVORITES_PER_USER` в `addToFavorites`). Сверх лимита `addToFavorites` бросает `LimitError` → 409, а не вытесняет старое: избранное — данные пользователя, молча терять их нельзя. Шоу, которое уже в списке, при лимите добавляется (идемпотентно). Проверка — после `await`: два одновременных `PUT` не пройдут лимит вдвоём.

```ts
// ✅ server/routes/favorites/favorites.ts — транспорт тонкий
favorites.put('/:id', async (c) => {
  const userId = requireUser(c);
  const id = parseShowId(c.req.param('id'));
  if (id === null) {
    return c.json(INVALID_ID, 400);
  }
  return c.json<FavoriteStatus>(await addToFavorites(userId, id));
});
```

## CORS и окружение

- `PORT` (по умолчанию 3001), `CORS_ORIGIN` — origin фронта (`https://<user>.github.io`; по умолчанию `http://localhost:5173`). Без запасного значения Hono получает `origin: undefined` и падает на каждом запросе. В `allowHeaders` есть `Authorization`, в `allowMethods` — `POST`.
- `JWT_SECRET` и `ACCESS_TOKEN_TTL_SECONDS` — `auth.md` (D-93). Шаблон всех переменных — `.env.example`.
- Локально фронт ходит через Vite proxy `/api` → `http://localhost:3001`, CORS не нужен.
- Скрипты: `pnpm dev` запускает параллельно `dev:client` (Vite) и `dev:server` (`node --watch`); `pnpm start` — сервер без watch (прод). Для preview в `.claude/launch.json` — отдельные конфиги `dev` и `server`.
- Деплой — `deploy/README.md` (D-80), хостинг выбран в D-60.

## Тесты

- Таски и шаги — юнит-тесты рядом (`cache`: лимит и вытеснение; `getOrLoad`: попадание, протухание, ошибка не кешируется, параллельные вызовы делят один `load`; `fetchWithCache`: путь, 5 минут; `searchShows`: фильтр, страницы, счётчики жанров, `isFavorite`; избранное: идемпотентность, изоляция пользователей; `token`: подделка, срок, `type`; вход, ротация и отзыв refresh).
- `entities` сбрасываются между тестами функцией `reset…()` из того же файла.
- Роуты — через `app.request()`: статусы и форма ответа. TVmaze в тестах не вызывается: `vi.stubGlobal('fetch', …)`.

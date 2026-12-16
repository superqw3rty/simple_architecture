# ДЗ-3, шаг 4: таски входа и выхода

Руководство к §4 из `hw3-plan.md`. Удаляется вместе с ним после сдачи ДЗ. Правила — `docs/ai/tasks.md`, `docs/ai/auth.md` («Клиент»), `docs/ai/boundaries.md` («Presenter ↔ Task»).

**Тесты уже в коде.** Нужно написать реализацию, чтобы они позеленели. Интерфейс пока не меняется: `login` и `logout` начнут вызывать в шагах 6 и 7.

## Задача

`@/api` уже умеет входить и выходить: ходит на сервер и хранит токены. Но кеш об этом не знает. После входа в нём всё ещё «гость», а после выхода — чужое избранное и звёзды в поиске.

Таска — это весь сценарий «пользователь вошёл»: запрос **и** приведение кеша в порядок.

| Что в кеше | Что с ним сделать при смене пользователя | Почему |
|---|---|---|
| сессия | записать нового пользователя (`setQueryData`) | ответ мы уже знаем, перезапрашивать незачем; сама она не обновится (`staleTime: Infinity`) |
| избранное | **удалить** (`removeQueries`) | это чужие данные, их нельзя показать даже на секунду |
| поиск | **инвалидировать** (`invalidateQueries`) | сами сериалы те же, неверны только флаги `isFavorite`: старое можно показывать, пока грузится новое |

Порядок работы: 4.1 → 4.2 → 4.3 → 4.4. Коммит один на весь шаг.

## 4.1. Общая часть: `applySession`

Вход и выход делают с кешем одно и то же, отличается только пользователь: объект или `null`. Чтобы не писать это дважды, выносим в отдельную таску (в `tasks.md`: таску можно собирать из других тасок).

```
src/logic/tasks/applySession/
  applySession.ts
  applySession.test.ts   ← есть
  index.ts               # export { applySession } from './applySession';
```

```ts
// The user changed: signed in, or left (null). Brings the cache in line with that.
export async function applySession(user: User | null): Promise<void> {
  // 1. Отменить идущий запрос сессии:
  //    await queryClient.cancelQueries({ queryKey: authQueries.session().queryKey });
  // 2. Записать { user } в сессию: queryClient.setQueryData(тот же ключ, ...)
  // 3. Удалить всё избранное: queryClient.removeQueries({ queryKey: favoriteQueries.all() })
  // 4. Дождаться инвалидации поиска: await queryClient.invalidateQueries(...) по showQueries.all()
}
```

`User` — `import type { User } from '#shared'`.

**Зачем пункт 1** (в плане его не было). Приложение открылось и спросило «кто я?». Пока ответ в пути, пользователь вошёл. Мы записали его в кеш, а потом пришёл старый ответ «гость» и затёр запись. `cancelQueries` говорит кешу: ответ на тот запрос больше не нужен.

```powershell
pnpm exec vitest run src/logic/tasks/applySession
```

## 4.2. `login`

```
src/logic/tasks/login/
  login.ts
  login.test.ts   ← есть
  constants.ts    # LOGIN_ERROR
  types.ts        # LoginResult
  index.ts        # функция, LOGIN_ERROR, тип LoginResult
```

Контракт с презентером:

```ts
login(email: string): Promise<{ error: 'invalidEmail' | 'failed' | null }>
```

`constants.ts` и `types.ts` напиши по образцу `toggleFavorite`.

Алгоритм:

```
try: user = await (login из @/api)(email)
catch: вернуть { error: isInvalidEmailError(error) ? invalidEmail : failed }
await applySession(user)
вернуть { error: null }
```

Подсказки:

- Таска и функция из `@/api` называются одинаково. Импортируй под другим именем: `import { login as sendLogin } from '@/api';`.
- В `try` — только запрос. Всё, что после успеха, — вне его: иначе ошибка в работе с кешем притворится ошибкой входа. Так же сделано в `toggleFavorite`.
- Email не обрезай и не приводи к нижнему регистру: это делает сервер.
- Никаких переходов и текстов: куда идти после входа, решит презентер `useLogin` (шаг 6).

## 4.3. `logout`

```
src/logic/tasks/logout/
  logout.ts
  logout.test.ts   ← есть
  index.ts         # export { logout } from './logout';
```

```ts
logout(): Promise<void>   // не бросает никогда
```

Алгоритм:

```
try: await (logout из @/api)()
catch: ничего не делать
await applySession(null)
```

- **Почему ошибку можно проглотить.** `logout` из `@/api` стирает токены в `finally`, то есть пользователь вышел в любом случае. Показывать «не удалось выйти» было бы неправдой.
- Пустой `catch` без комментария выглядит как забытый: напиши в нём, почему он пустой.
- **Порядок важен:** сначала запрос, потом кеш. Если сначала инвалидировать поиск, он перезапросится ещё со старым токеном.

```powershell
pnpm exec vitest run src/logic/tasks/login src/logic/tasks/logout
```

## 4.4. `toggleFavorite`: ошибка `signedOut`

Сценарий: на экране пользователь «вошедший», а сервер отвечает на звезду 401 (прошло 5 дней, сервер перезапустили). `http` уже попробовал refresh и не смог. Сейчас пользователь увидит «Try again», хотя повтор не поможет: нужно войти.

Три правки:

1. `toggleFavorite/constants.ts` — третье значение `signedOut`. Обнови комментарий над константой.
2. `toggleFavorite.ts`, в `catch` — **перед** проверкой лимита:

   ```ts
   if (isUnauthorizedError(error)) {
     // инвалидировать сессию (ключ authQueries.session().queryKey) и дождаться
     // вернуть { isFavorite, error: TOGGLE_FAVORITE_ERROR.signedOut }
   }
   ```

3. Текст toast: `SIGNED_OUT_TEXT = 'Sign in to update your favorites.'` в `FavoriteButton/constants.ts`, и `getResultToast` выбирает из трёх текстов.

Для пункта 3: два вложенных тернарника читаются плохо. Удобнее словарь:

```ts
const ERROR_TEXT: Record<ToggleFavoriteError, string> = { /* limit, failed, signedOut */ };
```

TypeScript сам напомнит про текст, когда появится четвёртая ошибка. Тип `ToggleFavoriteError` нужно добавить в реэкспорт `toggleFavorite/index.ts`.

**Зачем инвалидировать сессию.** `QueryCache.onError` из шага 3.5 ловит 401 только у **запросов** (`useQuery`). Таска вызывает `addFavorite` напрямую, мимо кеша, поэтому сообщить о пропавшем входе должна сама.

```powershell
pnpm exec vitest run src/logic/tasks/toggleFavorite FavoriteButton
```

## Готово, когда

- `pnpm check` зелёный;
- в тасках нет React, роутера и текстов UI;
- компоненты не изменены, кроме текста и `getResultToast` у `FavoriteButton`;
- skill `arch-review` без замечаний;
- коммит `Add login and logout tasks`.

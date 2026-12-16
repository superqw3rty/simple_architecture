# Роутинг (Router)

Буква **R** из VIPER. Роутер — `@tanstack/react-router` (D-57). Страницы: `/` — поиск, `/favorites` — избранное (только для вошедшего), `/login` — вход.

## Правила

- **Маршруты описаны в коде** в `src/router/` (дерево маршрутов, `validateSearch`, создание роутера). Файлового роутинга и кодогенерации нет.
- **Hash history:** адреса вида `/#/favorites`, `/#/?q=murder`. GitHub Pages не умеет отдавать `index.html` на любой путь, а превью PR живут в подпапках. Почему не 404.html-хак: он ломает прямые ссылки на превью и требует скрипта.
- **Навигация — только в презентере:** `useNavigate`, `useSearch`, `useParams` вызываются в `logic/` компонента. Навигация не бизнес-логика, она зависит от среды (браузер, мобильное приложение), поэтому в таски не попадает.
- Во view допустим `<Link to="/favorites">`: это JSX без логики. Вычислять `to`/`search` для ссылки — работа презентера.
- **Состояние, которое должно пережить «Назад» или быть ссылкой, — в URL.** Поиск хранит в search-параметрах `q` (терм после debounce), `genre`, `page`. Набираемый текст поля — локальный `useState` презентера поля (`useSearchInput`): черновик и выполненный поиск — разные состояния, а `value` поля из асинхронного роутера сбивал бы курсор (D-73).
- **История:** каждый выполненный поиск, выбор жанра и страницы — новая запись, «Назад» проходит по ним и возвращает выдачу вместе с текстом в поле. Значения по умолчанию (страница 1, все жанры) в URL не пишутся (D-73).
- Search-параметры валидируются в `validateSearch` маршрута (`src/router/utils/parseSearch/parseSearch.ts`): неверное значение отбрасывается (страница 1, все жанры), пустая строка → параметра нет. `parseSearch` возвращает все ключи, даже `undefined`: роутер кладёт результат поверх сырого search, и пропущенный ключ пропустил бы `?page=abc`. Значения не проходят через JSON (`searchSerialization.ts`): `?q=1e3` остаётся текстом. Презентер получает уже типизированные значения.
- **Возврат со страницы** — `<Link>` с настоящим `href` (открывается в новой вкладке) и `history.back()` по обычному клику, если есть куда (`useCanGoBack`): так возвращается та же выдача. Пример — `src/pages/Favorites/BackLink/logic/useBackLink.ts`.
- **Роутер собирается только в `src/router/`:** `createRouter`, `createRoute`, `createRootRoute`, `create*History`. Объект `router` (`@/router`) импортирует только `main.tsx`, чтобы смонтировать `<RouterProvider>`. Презентер навигирует хуками (`useNavigate`, `useCanGoBack`, `useRouter`), а не импортом `router`. **Почему:** с объектом роутера навигация «утекает» из презентера в любой модуль, в том числе в таску (D-72).
- **View берёт из `@tanstack/react-router` только `Link` и `Outlet`.** Куда ведёт ссылка (`to`, `search`, `params`, `hash`, `state`), считает презентер; во view попадает готовое значение или строковый литерал. **Почему:** функция или шаблонная строка в `search`/`to` — это логика, её не проверить тестом (D-72).

  ```tsx
  // ❌ куда ведёт ссылка, считается во view
  <Link to="/" search={(prev) => ({ ...prev, page: undefined })}>Back to search</Link>

  // ✅ готовый search пришёл из презентера
  <Link to="/" search={search}>Back to search</Link>
  ```

- **Тесты презентеров берут роутер только из `@/router/testing`:** там роутер на memory history. Настоящий роутер на hash history делит `window.location` между тестами. Создавать свой роутер в тесте тоже нельзя (D-72). `renderHookWithRouter(hook, { url })` — для презентера; `renderWithRouter(Page, { url, isFirstLoad })` — для компонента, `isFirstLoad` монтирует его как при первой загрузке приложения. Тестовый роутер рендерит один компонент на всех маршрутах, поэтому при переходе он не монтируется заново (пример обхода — `usePageHeading.test.ts`).
- **Страница только для вошедшего охраняется в презентере**, хуком `useRequireSignIn(redirect)`: гость уходит на `/login?redirect=<путь>` с `replace`. Не `beforeLoad`: роутер не знает про `@/api` и сессию (D-72, D-92). После входа `useLogin` переходит на `redirect` или `/`, тоже с `replace`, чтобы «Назад» не возвращал на форму.
- **`redirect` — только внутренний путь**: `validateSearch` маршрута `/login` пропускает строку, которая начинается с `/` и не с `//`, иначе параметра нет. Почему: `?redirect=https://evil.example` превратил бы вход в открытый редирект.
- Всё API роутера импортируется из `@tanstack/react-router`, а не из `@tanstack/history` или `@tanstack/router-core`: пакет реэкспортирует их, и зависимость остаётся одна.
- Таски и `src/api` роутер не импортируют вовсе (`tasks.md`, D-57).

```ts
// ✅ src/pages/ShowsExplorer/MainContent/logic/hooks/useSearchUrl.ts
const { q = '', genre, page = 1 } = useSearch({ from: '/' });
const navigate = useNavigate({ from: '/' });
const onGenreChange = useCallback(
  (next: string | null): void =>
    void navigate({ search: (prev) => ({ ...prev, genre: next ?? undefined, page: undefined }) }),
  [navigate],
);
```

```ts
// ❌ навигация в таске
export async function addToFavorites(show: Show): Promise<void> {
  await addFavorite(show.id);
  router.navigate({ to: '/favorites' });
}
```

## Связь с остальным

- Страница — самодостаточный компонент `src/pages/<Name>/` (`structure.md`, D-76): `src/pages/ShowsExplorer/`, `src/pages/Favorites/`. `src/AppLayout/` — корень маршрутов: оболочка страницы (колонка `container` во всю высоту экрана, D-94) с `<Outlet />` внутри и toast-уведомления. Страница возвращает фрагмент, а не свою обёртку. Верхнюю панель `src/components/TopBar/` рендерит каждая страница сама: на поиске в её слот встаёт поле поиска (D-73).
- **У каждой страницы свой `h1`** с `tabIndex={-1}`; на поиске он скрыт визуально (`visually-hidden`), Brand в панели — ссылка, а не заголовок. После перехода на другую страницу фокус встаёт на этот `h1`, при первой загрузке — нет: хук `@/logic/hooks/usePageHeading` (`accessibility.md`, D-73).
- **Часть адреса до `#` убирается при старте** (`src/router/utils/dropQueryBeforeHash/dropQueryBeforeHash.ts`, вызов в `router.ts` до создания истории). Hash history в TanStack приклеивает её к последнему параметру после `#`: ссылка `…/?utm=x#/?q=murder&page=2` открыла бы страницу 1, потому что `page` стал бы `"2?utm=x"`. Всё состояние приложения живёт после `#`, поэтому `?utm=…` и подобное теряется без вреда.

## Автопроверка

ESLint (`eslint.config.js`, константы `ROUTER_*`, блоки 5a–6a): API создания роутера вне `src/router/`, `@/router` вне `main.tsx`, роутер в тесте не из `@/router/testing`, хуки роутера во view, вычисленные `to`/`search`/`params`/`hash`/`state` у `<Link>`, роутер в тасках и `src/api`, импорт `@tanstack/history` и `@tanstack/router-core`. Что состояние поиска лежит в URL, проверяет только `arch-review`.

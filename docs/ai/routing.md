# Роутинг (Router)

Буква **R** из VIPER. Роутер — `@tanstack/react-router` (D-57). Страницы: `/` — поиск, `/favorites` — избранное.

## Правила

- **Маршруты описаны в коде** в `src/router/` (дерево маршрутов, `validateSearch`, создание роутера). Файлового роутинга и кодогенерации нет.
- **Hash history:** адреса вида `/#/favorites`, `/#/?q=murder`. GitHub Pages не умеет отдавать `index.html` на любой путь, а превью PR живут в подпапках. Почему не 404.html-хак: он ломает прямые ссылки на превью и требует скрипта.
- **Навигация — только в презентере:** `useNavigate`, `useSearch`, `useParams` вызываются в `logic/` компонента. Навигация не бизнес-логика, она зависит от среды (браузер, мобильное приложение), поэтому в таски не попадает.
- Во view допустим `<Link to="/favorites">`: это JSX без логики. Вычислять `to`/`search` для ссылки — работа презентера.
- **Состояние, которое должно пережить «Назад» или быть ссылкой, — в URL.** Поиск хранит в search-параметрах `q` (терм после debounce), `genre`, `page`. Набираемый текст поля — локальный `useState`.
- Search-параметры валидируются в `validateSearch` маршрута: неверный `page` → 1, пустая строка → параметра нет. Презентер получает уже типизированные значения.
- **Роутер собирается только в `src/router/`:** `createRouter`, `createRoute`, `createRootRoute`, `create*History`. Объект `router` (`@/router`) импортирует только `main.tsx`, чтобы смонтировать `<RouterProvider>`. Презентер навигирует хуками (`useNavigate`, `useCanGoBack`, `useRouter`), а не импортом `router`. **Почему:** с объектом роутера навигация «утекает» из презентера в любой модуль, в том числе в таску (D-72).
- **View берёт из `@tanstack/react-router` только `Link` и `Outlet`.** Куда ведёт ссылка (`to`, `search`, `params`, `hash`, `state`), считает презентер; во view попадает готовое значение или строковый литерал. **Почему:** функция или шаблонная строка в `search`/`to` — это логика, её не проверить тестом (D-72).

  ```tsx
  // ❌ src/FavoritesPage/BackLink/BackLink.tsx
  <Link to="/" search={(prev) => ({ ...prev, page: undefined })}>Back to search</Link>

  // ✅ search собран в logic/useBackLink.ts
  <Link to="/" search={search}>Back to search</Link>
  ```

- **Тесты презентеров берут роутер только из `@/router/testing`:** там роутер на memory history. Настоящий роутер на hash history делит `window.location` между тестами. Создавать свой роутер в тесте тоже нельзя (D-72).
- Всё API роутера импортируется из `@tanstack/react-router`, а не из `@tanstack/history` или `@tanstack/router-core`: пакет реэкспортирует их, и зависимость остаётся одна.
- Таски и `src/api` роутер не импортируют вовсе (`tasks.md`, D-57).

```ts
// ✅ src/ShowsExplorer/MainContent/logic/hooks/useShowsSearch.ts
const { q = '', genre, page = 1 } = useSearch({ from: '/' });
const navigate = useNavigate({ from: '/' });
const selectGenre = useCallback(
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

- Страница — самодостаточный компонент `src/<PageName>/` (`structure.md`): `src/ShowsExplorer/`, `src/FavoritesPage/`. Общая обвязка (верхняя панель, `<Outlet />`, toast-уведомления) — `src/AppLayout/`.
- Фокус при смене страницы переводится на заголовок новой страницы (`accessibility.md`).

## Автопроверка

ESLint (`eslint.config.js`, константы `ROUTER_*`, блоки 5a–6a): API создания роутера вне `src/router/`, `@/router` вне `main.tsx`, роутер в тесте не из `@/router/testing`, хуки роутера во view, вычисленные `to`/`search`/`params`/`hash`/`state` у `<Link>`, роутер в тасках и `src/api`, импорт `@tanstack/history` и `@tanstack/router-core`. Что состояние поиска лежит в URL, проверяет только `arch-review`.

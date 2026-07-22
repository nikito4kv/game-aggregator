# Game Aggregator

Небольшое тестовое задание: backend собирает игры из внешних API, приводит разные форматы к общей модели и отдаёт их frontend-приложению.

## Что реализовано

- общий интерфейс `Game`;
- абстрактные `Repository`, `GameSyncService` и `GameResolverService`;
- один `GameResolver` с методами `getById`, `find`, `sync`, `addSyncService`;
- два sync-сервиса для разных внешних форматов и два адаптера;
- in-memory repository для запуска без PostgreSQL и Docker;
- API для получения игры, списка, запуска и синхронизации;
- две страницы с красной и зелёной кнопками из глобального контекста;
- общая карточка игры и загрузка списка через TanStack Query;
- unit, API, component и один e2e-тест.

## Структура

```text
apps/api/src/games/       доменная логика, адаптеры, repository и HTTP router
apps/api/db/schema.sql    краткий пример модели PostgreSQL
apps/web/src/             React-приложение, страницы, контекст и GameCard
packages/game-contracts/  используемые API-контракты
e2e/                      один сквозной сценарий
```

Поток backend: HTTP endpoint → `GameResolver` или `GameLaunchService` → sync-сервис/адаптер → repository.

Стили фронта: Tailwind — раскладка и утилиты; SCSS-модули — только то, что неудобно выражать утилитами (сложные селекторы, keyframes); цветовые токены — CSS-переменные в `index.css`, единственный источник.

## Соответствие ТЗ

| Пункт                                        | Реализация / проверка                               |
| -------------------------------------------- | --------------------------------------------------- |
| Абстрактные классы и `Game`                  | `apps/api/src/games/*.ts`, resolver/sync tests      |
| Четыре endpoint                              | `games-router.ts`, API tests                        |
| Один resolver и несколько sync-сервисов      | `game-resolver.ts`, `aggregators/`, unit tests      |
| Разные внешние модели и адаптеры             | `aggregator-a.ts`, `aggregator-b.ts`, adapter tests |
| Краткая модель БД                            | `apps/api/db/schema.sql`, ручная проверка           |
| Контекст, красная и зелёная кнопки, карточка | `apps/web/src/`, component tests                    |
| Простой path без router-библиотеки           | `App.tsx`, e2e test                                 |

## Запуск

Установить зависимости:

```bash
npm ci
```

В двух терминалах запустить API и frontend:

```bash
npm run dev
npm run dev:web
```

API работает на `http://localhost:3001`, frontend — на `http://localhost:5173`.

## Проверки

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

Или все проверки одной командой:

```bash
npm run verify
```

## API

```text
GET  /games             список игр
GET  /games/:id         одна игра
POST /games/:id/launch  ссылка для запуска
POST /games/sync        синхронизация всех или выбранного агрегатора
```

Тело выборочной синхронизации: `{ "aggregator": "aggregator-a" }`. Пустой объект синхронизирует оба источника.

## Модель БД

`apps/api/db/schema.sql` содержит одну таблицу `games`, уникальность пары `(aggregator, external_id)` и индекс по названию. Это только пример схемы: runtime использует память процесса.

## Осознанные ограничения

- данные сбрасываются при перезапуске API;
- адреса двух внешних API заданы в composition root;
- запуск игры учебный и возвращает демонстрационную ссылку;
- нет авторизации, пагинации, фоновых задач и production-инфраструктуры — они не требуются в ТЗ;
- при ошибочном элементе sync сохраняет корректные элементы и возвращает число отклонённых.

## Использование AI

AI использовался как помощник при анализе требований, упрощении структуры и проверке кода. Итоговые решения и соответствие ТЗ проверены по тестам и вручную.

# Game Aggregator (подробное описание, RU)

Полное описание на русском. Краткая английская версия — в [корневом README](../README.md).

Backend собирает игры из внешних API, приводит разные форматы к общей модели и отдаёт их frontend-приложению.

## Что реализовано

- общий интерфейс `Game`;
- абстрактные `Repository`, `GameSyncService` и `GameResolverService`;
- один `GameResolver` с методами `getById`, `find`, `sync`, `addSyncService`;
- два sync-сервиса для разных внешних форматов и два адаптера;
- in-memory repository для запуска без PostgreSQL и Docker;
- API для получения игры, списка, запуска и синхронизации;
- две страницы с красной и зелёной кнопками из глобального контекста;
- общая карточка игры, кнопка синхронизации и загрузка списка через TanStack Query;
- заглушки внешних агрегаторов (`npm run dev:aggregators`) для локального демо и e2e;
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

## Что где реализовано

| Возможность                                  | Реализация / проверка                                                                                                        |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Абстрактные классы и `Game`                  | `apps/api/src/games/*.ts`, resolver/sync tests                                                                               |
| Четыре endpoint                              | `games-router.ts`, API tests                                                                                                 |
| Один resolver и несколько sync-сервисов      | `game-resolver.ts`, `aggregators/`, unit tests                                                                               |
| Разные внешние модели и адаптеры             | `aggregator-a.ts`, `aggregator-b.ts`, adapter tests                                                                          |
| Краткая модель БД                            | `apps/api/db/schema.sql`, ручная проверка                                                                                    |
| Контекст, красная и зелёная кнопки, карточка | `apps/web/src/`, component tests                                                                                             |
| Простой path без router-библиотеки           | `App.tsx`, e2e test                                                                                                          |
| Таймауты внешних вызовов                     | `AdapterGameSyncService` (`AbortSignal.timeout`), `sync-service.test.ts`                                                     |
| Изоляция ошибок между агрегаторами           | `GameResolver#run` переводит ошибку в `status: 'failed'`, не роняя остальные; `game-resolver.test.ts`, `integration.test.ts` |

## Запуск

Установить зависимости:

```bash
npm ci
```

В трёх терминалах запустить заглушки внешних агрегаторов, API и frontend:

```bash
npm run dev:aggregators
```

```bash
npm run dev
```

```bash
npm run dev:web
```

API работает на `http://localhost:3001`, frontend — на `http://localhost:5173`.

`npm run dev:aggregators` поднимает два локальных сервера (`4101` и `4102`) по адресам,
заданным в composition root. Они отдают данные в двух разных внешних форматах, поэтому
кнопка «Синхронизировать» на странице работает сразу и наполняет каталог. Без них
приложение тоже запускается, но синхронизация вернёт `failed` по каждому агрегатору —
это нормальная демонстрация изоляции ошибок.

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
GET  /games             список игр, с пагинацией и фильтрами
GET  /games/:id         одна игра
POST /games/:id/launch  ссылка для запуска
POST /games/sync        синхронизация всех или выбранного агрегатора
```

### `GET /games`

Query-параметры (все опциональны, валидируются `gameQuerySchema`):

| Параметр   | По умолчанию | Описание                                   |
| ---------- | ------------ | ------------------------------------------ |
| `limit`    | `50`         | размер страницы, `1..100`                  |
| `offset`   | `0`          | смещение от начала отфильтрованного списка |
| `category` | —            | точное совпадение по категории             |
| `search`   | —            | регистронезависимый поиск по названию      |

Ответ — `{ items, total }`, где `total` — размер полного отфильтрованного набора (не только текущей страницы), `items` — срез `[offset, offset + limit)`:

```json
{ "items": [{ "id": "…", "aggregator": "aggregator-a", "…": "…" }], "total": 42 }
```

### `POST /games/sync`

Тело: `{ "aggregator": "aggregator-a" }`. Пустой объект синхронизирует все зарегистрированные источники.

Ответ — массив результатов по каждому запущенному агрегатору; каждый элемент — union по `status`, ошибка одного агрегатора не мешает остальным попасть в ответ как `"ok"`:

```json
[
  { "status": "ok", "aggregator": "aggregator-a", "synced": 12, "rejected": 1 },
  { "status": "failed", "aggregator": "aggregator-b", "reason": "aggregator-b unreachable" }
]
```

## Модель БД

`apps/api/db/schema.sql` содержит одну таблицу `games`, уникальность пары `(aggregator, external_id)` и индекс по названию. Это только пример схемы: runtime использует память процесса.

## Осознанные ограничения

- данные сбрасываются при перезапуске API;
- адреса двух внешних API заданы в composition root, а их заглушки — в `scripts/dev-aggregators.mjs`;
- запуск игры учебный и возвращает демонстрационную ссылку;
- нет авторизации, фоновых задач и production-инфраструктуры — они вне границ проекта;
- при ошибочном элементе sync сохраняет корректные элементы и возвращает число отклонённых.

## Использование AI

AI использовался как помощник при анализе требований, упрощении структуры и проверке кода. Итоговые решения проверены по тестам и вручную.

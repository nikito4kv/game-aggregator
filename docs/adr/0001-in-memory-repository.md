# 0001. In-memory реализация Repository вместо Postgres

## Статус

Принято.

## Контекст

ТЗ тестового задания прямо разрешает не поднимать инфраструктуру для локального
запуска — сервис должен работать без Docker и без развёрнутого Postgres.
Одновременно каталог игр и синхронизация с агрегаторами должны вести себя как
если бы за ними стояла настоящая БД: устойчивые `id`, идемпотентный upsert по
естественному ключу `(aggregator, externalId)`, пагинация и фильтрация.

## Решение

Данные инкапсулированы за абстракцией `Repository<TEntity, TId, TDraft>`
(`apps/api/src/games/repository.ts`), которая не знает про способ хранения:

- `getById(id)`,
- `find(query)` → `Page<TEntity>` (пагинация/фильтры),
- `saveMany(items)` — upsert по естественному ключу, сохраняющий `id` при
  повторном сохранении того же элемента.

Единственная реализация на сейчас — `InMemoryGameRepository`
(`apps/api/src/games/in-memory-game-repository.ts`): `Map<id, Game>` плюс
вторичный индекс `Map<"aggregator:externalId", id>` для upsert за O(1).

SQL-модель, рассчитанная на будущую Postgres-реализацию, приложена как
`apps/api/db/schema.sql` — таблица `games` с `UNIQUE (aggregator, external_id)`,
индексами под основной фильтр (категория) и поиск по подстроке (`pg_trgm`),
и примером `INSERT ... ON CONFLICT ... DO UPDATE`, реализующим тот же контракт
upsert, что и `saveMany`.

## Последствия

- Данные каталога живут только в памяти процесса и исчезают при рестарте —
  приемлемо для тестового задания и локальной разработки, неприемлемо для
  продакшена.
- Синхронизация с агрегаторами и повторные запуски `saveMany` идемпотентны:
  повторный upsert по тому же `(aggregator, externalId)` не создаёт дублей и
  сохраняет `id`.
- Замена на Postgres — это один новый класс `PostgresGameRepository`,
  реализующий тот же абстрактный `Repository`, плюс миграции по
  `schema.sql`. Вызывающий код (`GameResolver`, `GameLaunchService`,
  роутер) не меняется, так как зависит только от абстракции.

## Что понадобится при замене на Postgres

- Пул соединений (например, `pg` + `Pool`), передаваемый в конструктор
  `PostgresGameRepository`.
- Транзакция вокруг `saveMany`, чтобы batch upsert был атомарным.
- Upsert-запрос из примера в `schema.sql`
  (`INSERT ... ON CONFLICT (aggregator, external_id) DO UPDATE ...`).
- Реализация `find(query)` через `WHERE`/`LIMIT`/`OFFSET` с использованием
  индексов `games_category_idx` и `games_name_trgm_idx` (`ILIKE` / `%`
  оператор `pg_trgm`) вместо перебора в памяти.

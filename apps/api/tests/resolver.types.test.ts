import { describe, expectTypeOf, it } from 'vitest'
import { AggregatorASyncService } from '../src/games/aggregators/aggregator-a.js'
import { AggregatorBSyncService } from '../src/games/aggregators/aggregator-b.js'
import { GameResolver } from '../src/games/game-resolver.js'
import { InMemoryGameRepository } from '../src/games/in-memory-game-repository.js'

describe('GameResolver typing', () => {
  it('накапливает литералы агрегаторов', () => {
    const repository = new InMemoryGameRepository()
    const resolver = new GameResolver(repository)
      .addSyncService(new AggregatorASyncService(repository, 'http://x'))
      .addSyncService(new AggregatorBSyncService(repository, 'http://y'))
    const sync = resolver.sync.bind(resolver)
    expectTypeOf(sync).parameter(0).toEqualTypeOf<'aggregator-a' | 'aggregator-b' | undefined>()
  })

  it('getById не принимает произвольную строку вместо GameId', () => {
    // Функция ниже не вызывается: она существует только для того, чтобы
    // tsc проверил директиву на следующей строке. Реальный вызов сломал бы
    // рантайм теста, так как GameId — это только типовая проверка.
    const typeOnlyCheck = (resolver: GameResolver): void => {
      // @ts-expect-error произвольная строка не является GameId
      void resolver.getById('not-branded')
    }
    void typeOnlyCheck
  })
})

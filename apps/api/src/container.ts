import { AggregatorASyncService } from './games/aggregators/aggregator-a.js'
import { AggregatorBSyncService } from './games/aggregators/aggregator-b.js'
import { DEFAULT_TIMEOUT_MS } from './games/game-sync-service.js'
import { GameLaunchService } from './games/game-launch-service.js'
import { GameResolver } from './games/game-resolver.js'
import { InMemoryGameRepository } from './games/in-memory-game-repository.js'

export function createContainer() {
  const repository = new InMemoryGameRepository([
    {
      aggregator: 'aggregator-a',
      externalId: 'fruit-fiesta',
      name: 'Fruit Fiesta',
      provider: 'Demo Studio',
      category: 'slots',
    },
  ])
  const resolver = new GameResolver(repository)
    .addSyncService(
      new AggregatorASyncService(repository, 'http://127.0.0.1:4101/games', DEFAULT_TIMEOUT_MS),
    )
    .addSyncService(
      new AggregatorBSyncService(repository, 'http://127.0.0.1:4102/games', DEFAULT_TIMEOUT_MS),
    )
  return { resolver, launchService: new GameLaunchService(repository) }
}

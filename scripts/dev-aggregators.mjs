import http from 'node:http'

// Заглушки двух внешних агрегаторов для локального демо и e2e.
// Адреса совпадают с теми, что заданы в composition root (apps/api/src/container.ts),
// поэтому POST /games/sync начинает работать без дополнительной настройки.
// Форматы намеренно разные — к общей модели их приводят адаптеры.

const AGGREGATOR_A_PORT = 4101
const AGGREGATOR_B_PORT = 4102

// Агрегатор A: плоский массив, snake_case, запрашивается методом POST.
const aggregatorAGames = [
  { game_id: 'roulette-x', game_name: 'Roulette X', studio: 'A Studio', game_type: 'table' },
  { game_id: 'sun-quest', game_name: 'Sun Quest', studio: 'A Studio', game_type: 'slots' },
  // Намеренно неполный элемент: показывает, что sync сохраняет остальные
  // и возвращает счётчик rejected вместо падения всей синхронизации.
  { game_id: 'broken-one' },
]

// Агрегатор B: обёртка { data }, другие имена полей, запрашивается методом GET.
const aggregatorBGames = {
  data: [
    { id: 'live-blackjack', title: 'Live Blackjack', provider: 'B Studio', category: 'live' },
    { id: 'live-roulette', title: 'Live Roulette', provider: 'B Studio', category: 'live' },
  ],
}

function serve(port, payload, label) {
  const server = http.createServer((_request, response) => {
    response.setHeader('content-type', 'application/json')
    response.end(JSON.stringify(payload))
  })
  server.listen(port, '127.0.0.1', () => {
    console.log(`${label} listening on http://127.0.0.1:${port}`)
  })
  return server
}

const servers = [
  serve(AGGREGATOR_A_PORT, aggregatorAGames, 'aggregator-a'),
  serve(AGGREGATOR_B_PORT, aggregatorBGames, 'aggregator-b'),
]

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    for (const server of servers) server.close()
    process.exit(0)
  })
}

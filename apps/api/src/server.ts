import { createApp } from './app.js'
import { createContainer } from './container.js'
import { logger } from './logger.js'

const port = 3001

const server = createApp(createContainer()).listen(port, () => {
  logger.info(`API listening on http://localhost:${port}`)
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    logger.info('shutting down', { signal })
    server.close(() => process.exit(0))
  })
}

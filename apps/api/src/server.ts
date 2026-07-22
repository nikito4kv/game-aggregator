import { createApp } from './app.js'
import { createContainer } from './container.js'

const port = 3001
createApp(createContainer()).listen(port, () => {
  process.stdout.write(`API listening on http://localhost:${port}\n`)
})

import { rm } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const workspaceRoot = resolve(fileURLToPath(new URL('../', import.meta.url)))
const apiDirectory = resolve(workspaceRoot, 'apps/api')
const distDirectory = resolve(apiDirectory, 'dist')

if (dirname(distDirectory) !== apiDirectory || distDirectory === workspaceRoot) {
  throw new Error(`Refusing to clean unexpected build directory: ${distDirectory}`)
}

await rm(distDirectory, { recursive: true, force: true })

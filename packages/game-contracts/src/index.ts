import { z } from 'zod'

export const gameSchema = z
  .object({
    id: z.uuid(),
    aggregator: z.string().min(1),
    externalId: z.string().min(1),
    name: z.string().min(1),
    provider: z.string().min(1),
    category: z.string().min(1),
  })
  .strict()

export type GameResponse = z.infer<typeof gameSchema>
export const gamesSchema = z.array(gameSchema)

export const launchResponseSchema = z
  .object({
    gameId: z.uuid(),
    launchUrl: z.url(),
  })
  .strict()

export type LaunchResponse = z.infer<typeof launchResponseSchema>

export const syncRequestSchema = z
  .object({
    aggregator: z.string().min(1).optional(),
  })
  .strict()

export const syncResultSchema = z
  .object({
    aggregator: z.string().min(1),
    synced: z.number().int().nonnegative(),
    rejected: z.number().int().nonnegative(),
  })
  .strict()

export const syncResultsSchema = z.array(syncResultSchema)

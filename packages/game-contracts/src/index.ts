import { z } from 'zod'

declare const gameIdBrand: unique symbol
export type GameId = string & { readonly [gameIdBrand]: true }
export const gameIdSchema = z.uuid().transform((value) => value as GameId)

export const gameSchema = z
  .object({
    id: gameIdSchema,
    aggregator: z.string().min(1),
    externalId: z.string().min(1),
    name: z.string().min(1),
    provider: z.string().min(1),
    category: z.string().min(1),
  })
  .strict()

export type GameResponse = z.infer<typeof gameSchema>

export const gamesPageSchema = z
  .object({
    items: z.array(gameSchema),
    total: z.number().int().nonnegative(),
  })
  .strict()
export type GamesPage = z.infer<typeof gamesPageSchema>

export const gameQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
    category: z.string().min(1).optional(),
    search: z.string().min(1).max(100).optional(),
  })
  .strict()
export type GameQuery = z.infer<typeof gameQuerySchema>

export const launchResponseSchema = z
  .object({
    gameId: gameIdSchema,
    launchUrl: z.url(),
  })
  .strict()

export type LaunchResponse = z.infer<typeof launchResponseSchema>

export const syncRequestSchema = z
  .object({
    aggregator: z.string().min(1).optional(),
  })
  .strict()

export const syncResultSchema = z.discriminatedUnion('status', [
  z
    .object({
      status: z.literal('ok'),
      aggregator: z.string().min(1),
      synced: z.number().int().nonnegative(),
      rejected: z.number().int().nonnegative(),
    })
    .strict(),
  z
    .object({
      status: z.literal('failed'),
      aggregator: z.string().min(1),
      reason: z.string().min(1),
    })
    .strict(),
])
export type SyncResult = z.infer<typeof syncResultSchema>
export const syncResultsSchema = z.array(syncResultSchema)

export const ROUTES = {
  casino: '/casino',
  live: '/live',
} as const

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES]

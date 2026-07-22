import { CASINO_COMPONENTS } from '../../brands/casino/casino.components'
import { GamesBoard } from '../../entities/game/ui/GamesBoard'
import { ComponentsProvider } from '../../shared/ui/components-context'

export function CasinoPage() {
  return (
    <ComponentsProvider components={CASINO_COMPONENTS}>
      <GamesBoard />
    </ComponentsProvider>
  )
}

import { LIVE_COMPONENTS } from '../../brands/live/live.components'
import { GamesBoard } from '../../entities/game/ui/GamesBoard'
import { ComponentsProvider } from '../../shared/ui/components-context'

export function LivePage() {
  return (
    <ComponentsProvider components={LIVE_COMPONENTS}>
      <GamesBoard />
    </ComponentsProvider>
  )
}

import type { GameState } from '../game/types'
import { handKey, type BindPeek, type PeekKey } from '../lib/peek'
import { Card } from './Card'

interface HandProps {
  state: GameState
  bindPeek: BindPeek
  peekKey: PeekKey | null
}

export function Hand({ state, bindPeek, peekKey }: HandProps) {
  const hand = state.players.dev.hand
  // While one of your cards is open, the hand fades back so the preview's buttons stand out over it.
  const dimmed = peekKey?.startsWith('hand:') ?? false
  return (
    <div className={`hand ${hand.length <= 4 ? 'hand--loose' : ''} ${dimmed ? 'is-dimmed' : ''}`} aria-label="Your hand">
      {hand.map((card, i) => {
        const key = handKey(card.uid)
        const lifted = peekKey === key
        return (
          <Card
            key={card.uid}
            card={card}
            side="dev"
            variant="hand"
            lifted={lifted}
            style={{ zIndex: lifted ? 20 : i + 1 }}
            {...bindPeek(key)}
          />
        )
      })}
    </div>
  )
}

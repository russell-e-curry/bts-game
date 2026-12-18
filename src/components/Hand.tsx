import { effectivePower } from '../game/engine'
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
  return (
    <div className={`hand ${hand.length <= 4 ? 'hand--loose' : ''}`} aria-label="Your hand">
      <span className="hand__deck">{state.players.dev.drawPile.length} in deck</span>
      {hand.map((card, i) => {
        const key = handKey(card.uid)
        const lifted = peekKey === key
        return (
          <Card
            key={card.uid}
            card={card}
            side="dev"
            variant="hand"
            power={effectivePower(state, 'dev', card)}
            lifted={lifted}
            style={{ zIndex: lifted ? 20 : i + 1 }}
            {...bindPeek(key)}
          />
        )
      })}
    </div>
  )
}

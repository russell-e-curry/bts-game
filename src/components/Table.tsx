import type { ReactNode } from 'react'
import { cardDef, whoseTurn } from '../game/engine'
import type { GameState, Side } from '../game/types'
import { tableKey, type BindPeek, type PeekKey } from '../lib/peek'
import { Card } from './Card'

interface TableProps {
  state: GameState
  bindPeek: BindPeek
  peekKey: PeekKey | null
  /** Your card glows once both cards are down (see useRoundOutro). */
  glow: boolean
  /** The history strip, shown to the left of the two slots. */
  children?: ReactNode
}

export function Table({ state, bindPeek, peekKey, glow, children }: TableProps) {
  const turn = whoseTurn(state)
  const result = state.lastRound

  const slot = (side: Side) => {
    const card = state.table[side]
    return (
      <div className="slot">
        {card ? (
          <Card
            key={card.uid}
            card={card}
            side={side}
            variant="table"
            lifted={peekKey === tableKey(side)}
            // A character glows yellow from the moment it's played: it's staying on the board.
            live={cardDef(card).character}
            // Your card drops in; the manager's flips over from his hand (see useManagerFlip).
            className={side === 'mgr' ? undefined : glow ? 'landed is-glowing' : 'landed'}
            data-table-card={side}
            {...bindPeek(tableKey(side))}
          />
        ) : (
          <div className={`slot__empty slot__empty--${side} ${turn === side ? 'is-waiting' : ''}`}>
            {side === 'dev' ? (turn === 'dev' ? 'Your move' : 'Your card') : 'Manager’s Card'}
          </div>
        )}
      </div>
    )
  }

  // The manager's slot sits above yours, in line with the history rows beside it.
  return (
    <main className="table" aria-label="Table">
      {children}
      <div className="duel">
        {slot('mgr')}
        {slot('dev')}
      </div>
      {/* The round's outcome isn't shown as text; screen readers still hear it. */}
      <span className="sr-only" aria-live="polite">{result ? result.summary : ''}</span>
    </main>
  )
}

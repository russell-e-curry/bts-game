import { effectivePower, whoseTurn } from '../game/engine'
import type { GameState, Side } from '../game/types'
import { tableKey, type BindPeek, type PeekKey } from '../lib/peek'
import { Card } from './Card'

interface TableProps {
  state: GameState
  bindPeek: BindPeek
  peekKey: PeekKey | null
  /** Your card glows once both cards are down (see useRoundOutro). */
  glow: boolean
}

export function Table({ state, bindPeek, peekKey, glow }: TableProps) {
  const turn = whoseTurn(state)
  const result = state.lastRound
  let hint = ''
  if (turn === 'dev') hint = state.phase === 'lead' ? 'Your lead. Hover or tap a card, then play it.' : 'Your turn to respond. Beat Gary’s card.'
  else if (turn === 'mgr') hint = state.phase === 'lead' ? 'Gary leads this round. He’s thinking…' : 'Gary is thinking…'

  const slot = (side: Side) => {
    const card = state.table[side]
    const power = card ? (result ? result[`${side}Power`] : effectivePower(state, side, card)) : 0
    return (
      <div className="slot">
        <span className={`slot__label slot__label--${side}`}>{side === 'dev' ? 'YOU' : 'GARY'}</span>
        {card ? (
          <Card
            key={card.uid}
            card={card}
            side={side}
            variant="table"
            power={power}
            lifted={peekKey === tableKey(side)}
            className={side === 'dev' && glow ? 'landed is-glowing' : 'landed'}
            data-table-card={side}
            {...bindPeek(tableKey(side))}
          />
        ) : (
          <div className={`slot__empty slot__empty--${side} ${turn === side ? 'is-waiting' : ''}`}>
            {side === 'dev'
              ? turn === 'dev' ? 'Your move' : 'Waiting for you'
              : turn === 'mgr' ? 'Gary is choosing…' : 'Waiting for Gary'}
          </div>
        )}
      </div>
    )
  }

  return (
    <main className="table" aria-label="Table">
      <div className="duel">
        {slot('mgr')}
        <span className="vs">VS</span>
        {slot('dev')}
      </div>
      <div className="result">
        <span>{hint}</span>
        {/* The round's outcome isn't shown as text any more; screen readers still hear it. */}
        <span className="sr-only" aria-live="polite">{result ? result.summary : ''}</span>
      </div>
    </main>
  )
}

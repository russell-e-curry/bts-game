import { useEffect, useMemo } from 'react'
import { cardDef } from '../game/engine'
import type { ActiveEffect, RoundRecord, Side } from '../game/types'
import { useDragScroll } from '../hooks/useDragScroll'
import { historyKey, type BindPeek, type PeekKey } from '../lib/peek'
import { Card } from './Card'

interface HistoryProps {
  /** Newest first, as the engine stores it. Shown oldest → newest, left to right, ending beside the table slots. */
  history: RoundRecord[]
  effects: ActiveEffect[]
  bindPeek: BindPeek
  peekKey: PeekKey | null
  /** Called when a mouse drag starts, so a hover preview doesn't follow the drag. */
  onDragStart?: () => void
  /** A round whose cards are still on their way from the table: its column is kept empty until they land. */
  pendingRound?: number
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function History({ history, effects, bindPeek, peekKey, onDragStart, pendingRound }: HistoryProps) {
  const rounds = useMemo(() => [...history].reverse(), [history])
  const { ref, isDragging, handlers } = useDragScroll<HTMLOListElement>(onDragStart)

  // Keep the newest round in view: scroll to the right end whenever a round is added
  // (and back to the start when a new game clears the history).
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.scrollTo({ left: el.scrollWidth, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }, [history.length, ref])

  const mini = (r: RoundRecord, side: Side) => {
    const card = r[side]
    const live = effects.some((e) => e.sourceUid === card.uid)
    const key = historyKey(r.round, side)
    const peek = bindPeek(key)
    return (
      <Card
        card={card}
        side={side}
        variant="mini"
        power={r[`${side}Power`]}
        winner={r.winner === side}
        live={live}
        lifted={peekKey === key}
        data-hist-card={`${r.round}:${side}`}
        label={`Round ${r.round}, ${side === 'dev' ? 'you' : 'the manager'} played ${cardDef(card).title}, power ${r[`${side}Power`]}${live ? ', still active' : ''}`}
        {...peek}
        // While dragging the strip, cards passing under the pointer shouldn't pop up.
        onMouseEnter={() => {
          if (!isDragging()) peek.onMouseEnter()
        }}
      />
    )
  }

  // No labels or headings: the cards line up with the manager's slot and yours, and tapping one shows its round and power.
  return (
    <section className="history" aria-label="Play history">
      <ol ref={ref} className="history__strip" {...handlers}>
        {rounds.map((r) => (
          <li key={r.round} className="round" style={r.round === pendingRound ? { visibility: 'hidden' } : undefined}>
            {mini(r, 'mgr')}
            {mini(r, 'dev')}
          </li>
        ))}
      </ol>
    </section>
  )
}

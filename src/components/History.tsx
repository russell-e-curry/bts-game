import { useEffect, useMemo } from 'react'
import { cardDef } from '../game/engine'
import type { ActiveEffect, RoundRecord, Side } from '../game/types'
import { useDragScroll } from '../hooks/useDragScroll'
import { historyKey, type BindPeek, type PeekKey } from '../lib/peek'
import { Card } from './Card'

interface HistoryProps {
  /** Newest first, as the engine stores it. Shown oldest → newest, left to right. */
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
  const wins = history.filter((r) => r.winner === 'dev').length
  const losses = history.filter((r) => r.winner === 'mgr').length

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
        label={`Round ${r.round}, ${side === 'dev' ? 'you' : 'Gary'} played ${cardDef(card).title}, power ${r[`${side}Power`]}${live ? ', still active' : ''}`}
        {...peek}
        // While dragging the strip, cards passing under the pointer shouldn't pop up.
        onMouseEnter={() => {
          if (!isDragging()) peek.onMouseEnter()
        }}
      />
    )
  }

  return (
    <section className="history" aria-label="Play history">
      <div className="history__head">
        <span>HISTORY · OLDEST → NEWEST</span>
        <span>{history.length > 0 ? `${wins}W · ${losses}L` : ''}</span>
      </div>
      {history.length === 0 ? (
        <div className="history__empty">Played cards land here round by round: Gary’s on top, yours below. Tap one to see it in full.</div>
      ) : (
        <ol ref={ref} className="history__strip" {...handlers}>
          {rounds.map((r) => (
            <li key={r.round} className="round" style={r.round === pendingRound ? { visibility: 'hidden' } : undefined}>
              <span className={`round__label round__label--${r.winner ?? 'tie'}`}>
                R{r.round} · {r.winner === 'dev' ? 'won' : r.winner === 'mgr' ? 'lost' : 'tie'}
              </span>
              {mini(r, 'mgr')}
              {mini(r, 'dev')}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

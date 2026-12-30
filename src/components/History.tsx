import { useEffect, useLayoutEffect, useMemo } from 'react'
import { cardDef } from '../game/engine'
import type { ActiveEffect, RoundRecord, Side } from '../game/types'
import { useDragScroll } from '../hooks/useDragScroll'
import { historyKey, type BindPeek, type PeekKey } from '../lib/peek'
import { Card } from './Card'

interface HistoryProps {
  /** Newest first, as the engine stores it. Shown oldest → newest, left to right, ending beside the table slots. */
  history: RoundRecord[]
  effects: ActiveEffect[]
  /** Uids of eliminated characters: shown faded. */
  eliminated: number[]
  bindPeek: BindPeek
  peekKey: PeekKey | null
  /** Called when a mouse drag starts, so a hover preview doesn't follow the drag. */
  onDragStart?: () => void
  /** A round whose cards are still on their way from the table: its column is kept empty until they land. */
  pendingRound?: number
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function History({ history, effects, eliminated, bindPeek, peekKey, onDragStart, pendingRound }: HistoryProps) {
  const rounds = useMemo(() => [...history].reverse(), [history])
  const { ref, handlers } = useDragScroll<HTMLOListElement>(onDragStart)

  // Keep the newest round in view: scroll to the right end whenever a round is added
  // (and back to the start when a new game clears the history).
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.scrollTo({ left: el.scrollWidth, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }, [history.length, ref])

  // That smooth scroll can be cut short (by a touch, a swipe's momentum or a resize), which would leave the
  // strip partway back. So jump to the end once the round's cards have landed, and whenever the strip changes size.
  const landed = pendingRound === undefined
  useLayoutEffect(() => {
    const el = ref.current
    if (landed && el) el.scrollLeft = el.scrollWidth
  }, [landed, ref])
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(() => {
      el.scrollLeft = el.scrollWidth
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])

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
        live={live}
        eliminated={eliminated.includes(card.uid)}
        lifted={peekKey === key}
        data-hist-card={`${r.round}:${side}`}
        label={`Round ${r.round}, ${side === 'dev' ? 'you' : 'the manager'} played ${cardDef(card).title}${live ? ', still active' : ''}`}
        {...peek}
      />
    )
  }

  // No labels or headings: the cards line up with the manager's slot and yours, and tapping one shows the full card.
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

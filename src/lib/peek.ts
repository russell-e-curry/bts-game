import { useCallback, useRef, useState } from 'react'
import { effectivePower } from '../game/engine'
import type { CardInstance, GameState, RoundRecord, Side } from '../game/types'

/**
 * Which card is blown up to full size.
 *   hand:<uid>          a card in your hand
 *   table:<side>        a card on the table this round
 *   hist:<round>:<side> a card from the history strip
 */
export type PeekKey = string

export interface PeekTarget {
  card: CardInstance
  side: Side
  source: 'hand' | 'table' | 'history'
  power: number
  record?: RoundRecord
}

export const handKey = (uid: number): PeekKey => `hand:${uid}`
export const tableKey = (side: Side): PeekKey => `table:${side}`
export const historyKey = (round: number, side: Side): PeekKey => `hist:${round}:${side}`

export function resolvePeek(s: GameState, key: PeekKey): PeekTarget | null {
  const [kind, a, b] = key.split(':')
  if (kind === 'hand') {
    const card = s.players.dev.hand.find((c) => c.uid === Number(a))
    return card ? { card, side: 'dev', source: 'hand', power: effectivePower(s, 'dev', card) } : null
  }
  if (kind === 'table') {
    const side = a as Side
    const card = s.table[side]
    return card ? { card, side, source: 'table', power: s.lastRound ? s.lastRound[`${side}Power`] : effectivePower(s, side, card) } : null
  }
  if (kind === 'hist') {
    const record = s.history.find((r) => r.round === Number(a))
    if (!record) return null
    const side = b as Side
    return { card: record[side], side, source: 'history', power: record[`${side}Power`], record }
  }
  return null
}

export interface PeekState {
  key: PeekKey
  /** Pinned by a tap or click: stays open with buttons until closed. */
  pinned: boolean
}

/** How long hover previews stay off after a pinned card closes. */
const HOVER_QUIET_MS = 500

/** Hover shows a card while the pointer is on it; a tap or click pins it open. */
export function usePeek() {
  const [peek, setPeek] = useState<PeekState | null>(null)
  // When a pinned card closes (Close or Play), the card that lands under the pointer shouldn't pop open by itself.
  const closedAt = useRef(0)

  const bind = useCallback(
    (key: PeekKey) => ({
      onMouseEnter: () => {
        if (Date.now() - closedAt.current < HOVER_QUIET_MS) return
        setPeek((p) => (p?.pinned ? p : { key, pinned: false }))
      },
      onMouseLeave: () => setPeek((p) => (p?.pinned ? p : null)),
      onClick: () => setPeek({ key, pinned: true }),
    }),
    [],
  )
  const close = useCallback(() => {
    closedAt.current = Date.now()
    setPeek(null)
  }, [])

  return { peek, bind, close }
}

export type BindPeek = ReturnType<typeof usePeek>['bind']

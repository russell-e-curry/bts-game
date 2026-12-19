import { useCallback, useRef, useState } from 'react'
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
  record?: RoundRecord
}

export const handKey = (uid: number): PeekKey => `hand:${uid}`
export const tableKey = (side: Side): PeekKey => `table:${side}`
export const historyKey = (round: number, side: Side): PeekKey => `hist:${round}:${side}`

export function resolvePeek(s: GameState, key: PeekKey): PeekTarget | null {
  const [kind, a, b] = key.split(':')
  if (kind === 'hand') {
    const card = s.players.dev.hand.find((c) => c.uid === Number(a))
    return card ? { card, side: 'dev', source: 'hand' } : null
  }
  if (kind === 'table') {
    const side = a as Side
    const card = s.table[side]
    return card ? { card, side, source: 'table' } : null
  }
  if (kind === 'hist') {
    const record = s.history.find((r) => r.round === Number(a))
    if (!record) return null
    const side = b as Side
    return { card: record[side], side, source: 'history', record }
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

  const bind = useCallback((key: PeekKey) => {
    // Opening a card pins it; another card can't be opened until it's closed with Close (or Play).
    const onClick = () => setPeek((p) => (p?.pinned ? p : { key, pinned: true }))
    // Cards in your hand only open on a tap or click. Table and history cards also preview on hover.
    if (key.startsWith('hand:')) return { onClick }
    return {
      onMouseEnter: () => {
        if (Date.now() - closedAt.current < HOVER_QUIET_MS) return
        setPeek((p) => (p?.pinned ? p : { key, pinned: false }))
      },
      onMouseLeave: () => setPeek((p) => (p?.pinned ? p : null)),
      onClick,
    }
  }, [])
  const close = useCallback(() => {
    closedAt.current = Date.now()
    setPeek(null)
  }, [])

  return { peek, bind, close }
}

export type BindPeek = ReturnType<typeof usePeek>['bind']

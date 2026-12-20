import { useCallback, useState } from 'react'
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

/** A tap or click opens a card; it stays open until Close (or Play) is pressed. Hovering does nothing. */
export function usePeek() {
  const [peek, setPeek] = useState<PeekState | null>(null)

  const bind = useCallback(
    (key: PeekKey) => ({
      // Another card can't be opened until the open one is closed.
      onClick: () => setPeek((p) => p ?? { key, pinned: true }),
    }),
    [],
  )
  const close = useCallback(() => setPeek(null), [])

  return { peek, bind, close }
}

export type BindPeek = ReturnType<typeof usePeek>['bind']

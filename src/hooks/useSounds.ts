import { useEffect, useRef } from 'react'
import type { GameState } from '../game/types'
import { playSound, preloadSounds } from '../lib/sounds'

/** Sound effects: a card played onto the table (yours or the manager's), and a card you trash. */
export function useSounds(state: GameState) {
  const devUid = state.table.dev?.uid
  const mgrUid = state.table.mgr?.uid
  const { discards } = state
  const lastDiscards = useRef(discards)

  useEffect(() => preloadSounds(['card-play', 'card-discard']), [])

  useEffect(() => {
    if (devUid !== undefined) playSound('card-play')
  }, [devUid])

  useEffect(() => {
    if (mgrUid !== undefined) playSound('card-play')
  }, [mgrUid])

  // Only when the count goes up: a new game sets it back to 0.
  useEffect(() => {
    if (discards > lastDiscards.current) playSound('card-discard')
    lastDiscards.current = discards
  }, [discards])
}

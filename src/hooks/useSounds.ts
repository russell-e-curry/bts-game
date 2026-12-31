import { useEffect, useRef } from 'react'
import type { GameState } from '../game/types'
import { playSound, preloadSounds } from '../lib/sounds'
import { LAND_MS } from './useRoundOutro'

/**
 * Sound effects: a card played onto the table (yours or the manager's), a card you trash, and the
 * counters in the sprint bar changing.
 */
export function useSounds(state: GameState) {
  const devUid = state.table.dev?.uid
  const mgrUid = state.table.mgr?.uid
  const { discards, seed, winner } = state
  const { backlog, debt, burnout, daysLeft } = state.sprint
  const counters = [backlog, debt, burnout, daysLeft].join('/')
  const lastDiscards = useRef(discards)
  const lastCounters = useRef({ seed, counters })

  useEffect(() => preloadSounds(['card-play', 'card-discard', 'counter-change', 'counter-lose', 'counter-win']), [])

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

  // One sound per update, however many counters moved: they all change at once. It waits for the card to
  // land, so it follows the card's own sound. The change that ends the game gets a win or lose sound instead.
  useEffect(() => {
    const last = lastCounters.current
    lastCounters.current = { seed, counters }
    // A new game (new seed) resets the counters silently.
    if (last.seed !== seed || last.counters === counters) return
    const sound = winner === 'dev' ? 'counter-win' : winner === 'mgr' ? 'counter-lose' : 'counter-change'
    const timer = setTimeout(() => playSound(sound), LAND_MS)
    return () => clearTimeout(timer)
  }, [seed, counters, winner])
}

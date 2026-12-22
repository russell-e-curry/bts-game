import { canPlayCard } from './engine'
import { rand } from './rng'
import type { CardInstance, GameState } from './types'

/**
 * The manager's strategy: for now, a random card from those he can play (an elimination card only
 * once its target is in play).
 * The pick is worked out from the game's seed and the day, so the same game always plays the same way,
 * and choosing doesn't move the game's own random sequence (the deck shuffles stay the same).
 */
export function chooseManagerCard(s: GameState): CardInstance | null {
  const hand = s.players.mgr.hand.filter((c) => canPlayCard(s, 'mgr', c))
  if (hand.length === 0) return null
  const [value] = rand((s.seed ^ Math.imul(s.round, 0x9e3779b1)) | 0)
  return hand[Math.floor(value * hand.length)]
}

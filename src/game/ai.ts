import { ability, cardDef, effectivePower } from './engine'
import type { CardInstance, GameState } from './types'

/**
 * Gary's strategy. Deliberately simple and predictable so it is easy to tune:
 * - Responding: play the weakest card that still wins. If nothing wins,
 *   throw a card that shields him, otherwise sacrifice his weakest card.
 * - Leading: start a lingering effect if he has one that isn't running yet,
 *   otherwise play a middle-of-the-road card and keep his best for later.
 */
export function chooseManagerCard(s: GameState): CardInstance | null {
  let hand = s.players.mgr.hand
  if (hand.length === 0) return null

  // Don't knock himself out with a self-damage card if there's any alternative.
  const safe = hand.filter((c) => (ability(cardDef(c), 'selfDamageOnPlay')?.amount ?? 0) < s.players.mgr.hp)
  if (safe.length > 0) hand = safe

  const byPower = [...hand].sort((a, b) => cardDef(a).power - cardDef(b).power)

  const devCard = s.table.dev
  if (s.phase === 'respond' && devCard) {
    const target = effectivePower(s, 'dev', devCard)
    const devWinsTies = !!ability(cardDef(devCard), 'winsTies')
    const winner = byPower.find((c) => {
      const p = effectivePower(s, 'mgr', c)
      return p > target || (p === target && !!ability(cardDef(c), 'winsTies') && !devWinsTies)
    })
    if (winner) return winner
    return byPower.find((c) => ability(cardDef(c), 'shieldOnLoss')) ?? byPower[0]
  }

  const linger = byPower.find(
    (c) => ability(cardDef(c), 'lingering') && !s.effects.some((e) => e.owner === 'mgr' && e.name === ability(cardDef(c), 'lingering')!.effect.name),
  )
  if (linger) return linger
  return byPower[Math.floor(byPower.length / 2)]
}

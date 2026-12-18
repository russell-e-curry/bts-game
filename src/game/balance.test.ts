/**
 * Balance check: plays thousands of games against the manager AI and prints how they end.
 * Skipped in `npm test`; run it with `npm run sim` after changing card numbers.
 *   random  you play a random card each round
 *   smart   you respond with the cheapest card that wins, and lead with your strongest
 */
import { it } from 'vitest'
import { createGame, reducer, whoseTurn, effectivePower } from './engine'
import { chooseManagerCard } from './ai'
import type { GameState } from './types'

type Strat = (s: GameState, r: () => number) => number
const random: Strat = (s, r) => s.players.dev.hand[Math.floor(r() * s.players.dev.hand.length)].uid
// "Sensible" player: respond with the cheapest winning card, else the weakest; lead with the strongest.
const smart: Strat = (s) => {
  const hand = [...s.players.dev.hand].sort((a, b) => effectivePower(s, 'dev', a) - effectivePower(s, 'dev', b))
  if (s.phase === 'respond' && s.table.mgr) {
    const t = effectivePower(s, 'mgr', s.table.mgr)
    return (hand.find((c) => effectivePower(s, 'dev', c) > t) ?? hand[0]).uid
  }
  return hand[hand.length - 1].uid
}

function run(strat: Strat, n: number) {
  let seed = 1; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const ends: Record<string, number> = {}; let rounds = 0; let backlogLeft = 0
  for (let g = 0; g < n; g++) {
    let s = createGame(1000 + g)
    while (s.phase !== 'over') {
      const t = whoseTurn(s)
      if (t === 'dev') s = reducer(s, { type: 'play', side: 'dev', uid: strat(s, r) })
      else if (t === 'mgr') s = reducer(s, { type: 'play', side: 'mgr', uid: chooseManagerCard(s)!.uid })
      else s = reducer(s, { type: 'nextRound' })
    }
    ends[s.ending!] = (ends[s.ending!] ?? 0) + 1; rounds += s.round; backlogLeft += s.sprint.backlog
  }
  return { ...Object.fromEntries(Object.entries(ends).map(([k, v]) => [k, Math.round((v / n) * 100) + '%'])), avgRounds: (rounds / n).toFixed(1), avgBacklogLeft: (backlogLeft / n).toFixed(1) }
}

it.runIf(process.env.npm_lifecycle_event === 'sim')('balance', () => {
  console.log('random', JSON.stringify(run(random, 3000)))
  console.log('smart ', JSON.stringify(run(smart, 3000)))
})

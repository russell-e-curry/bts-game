/**
 * Balance check: plays thousands of games against the manager AI and prints how they end.
 * Skipped in `npm test`; run it with `npm run sim` after changing card numbers.
 *   random  you play a random card each round
 *   smart   you play the card that burns the most backlog without pushing tech debt to 100%
 */
import { it } from 'vitest'
import { MAX_DEBT, canPlayCard, cardDef, createGame, reducer, whoseTurn } from './engine'
import { chooseManagerCard } from './ai'
import type { CardInstance, GameState } from './types'

type Strat = (s: GameState, r: () => number) => number
const playable = (s: GameState) => s.players.dev.hand.filter((c) => canPlayCard(s, 'dev', c))
const random: Strat = (s, r) => {
  const hand = playable(s)
  return hand[Math.floor(r() * hand.length)].uid
}
// "Sensible" player: burn as much backlog as possible without pushing tech debt to 100%.
const smart: Strat = (s) => {
  const score = (c: CardInstance) => {
    const { backlog, debt } = cardDef(c).impact
    return s.sprint.debt + debt >= MAX_DEBT ? 1000 : backlog + debt * 0.5
  }
  return playable(s).sort((a, b) => score(a) - score(b))[0].uid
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

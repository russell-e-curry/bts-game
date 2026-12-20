import { useCallback, useEffect, useReducer } from 'react'
import { createGame, reducer, whoseTurn } from '../game/engine'
import { randomSeed } from '../game/rng'

/** How long the manager "thinks" before playing, in ms. */
export const MANAGER_DELAY_MS = 900

export function useGame() {
  const [state, dispatch] = useReducer(reducer, undefined, () => createGame(randomSeed()))

  // The manager moves on his own whenever it's his turn.
  useEffect(() => {
    if (whoseTurn(state) !== 'mgr') return
    const timer = setTimeout(() => dispatch({ type: 'managerMove' }), MANAGER_DELAY_MS)
    return () => clearTimeout(timer)
  }, [state])

  const play = useCallback((uid: number) => dispatch({ type: 'play', side: 'dev', uid }), [])
  const discard = useCallback((uid: number) => dispatch({ type: 'discard', side: 'dev', uid }), [])
  const nextRound = useCallback(() => dispatch({ type: 'nextRound' }), [])
  const restart = useCallback(() => dispatch({ type: 'restart', seed: randomSeed() }), [])

  return { state, play, discard, nextRound, restart }
}

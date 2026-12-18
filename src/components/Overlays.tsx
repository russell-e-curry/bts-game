import { useEffect, useRef } from 'react'
import type { GameState } from '../game/types'

interface GameOverProps {
  state: GameState
  busy: boolean
  onRestart: () => void
}

export function GameOver({ state, busy, onRestart }: GameOverProps) {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => ref.current?.focus(), [])
  const won = state.winner === 'dev'
  const wins = state.history.filter((r) => r.winner === 'dev').length
  const losses = state.history.filter((r) => r.winner === 'mgr').length

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="gameover-title">
      <span className={`overlay__tag ${won ? 'is-dev' : 'is-mgr'}`}>
        {won ? 'PERFORMANCE REVIEW: EXCEEDS' : 'PERFORMANCE REVIEW: NEEDS IMPROVEMENT'}
      </span>
      <h2 id="gameover-title" className="overlay__title">{won ? 'Gary has been “reorged.”' : 'Burnout achieved.'}</h2>
      <p className="overlay__text">
        {won
          ? 'You’ve been promoted to his job. Your first 1:1 is in five minutes.'
          : 'Updating LinkedIn… “Open to work” banner applied.'}
      </p>
      <p className="overlay__stats">
        {state.round} rounds · {wins} won · {losses} lost
      </p>
      <button ref={ref} type="button" className="btn btn--dev btn--big" onClick={onRestart} disabled={busy}>
        {busy ? 'One moment…' : 'New sprint'}
      </button>
    </div>
  )
}

interface MenuProps {
  onClose: () => void
  onNewGame: () => void
}

export function Menu({ onClose, onNewGame }: MenuProps) {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="overlay overlay--sheet" role="dialog" aria-modal="true" aria-labelledby="menu-title">
      <div className="sheet">
        <h2 id="menu-title" className="sheet__title">How to play</h2>
        <ul className="sheet__rules">
          <li>Each round, you and Gary each play one card. Who goes first switches every round.</li>
          <li>Higher power wins. The loser takes the difference as damage, at least 2.</li>
          <li>Quirks bend the rules: bonuses for playing second, winning ties, shrugging off a loss.</li>
          <li>Some cards keep working for several rounds. Look for the chips under each name and the dot in the history.</li>
          <li>Drain Gary’s patience to 0 before he drains your sanity.</li>
        </ul>
        <div className="sheet__actions">
          <button ref={ref} type="button" className="btn btn--ghost" onClick={onClose}>
            Back to game
          </button>
          <button type="button" className="btn btn--light" onClick={onNewGame}>
            New game
          </button>
        </div>
      </div>
    </div>
  )
}

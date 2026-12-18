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
  const { backlog, debt, daysLeft } = state.sprint
  const ending = {
    shipped: {
      tag: 'SPRINT REVIEW: SHIPPED',
      title: 'Shipped it.',
      text: `Done with ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} to spare and ${debt}% tech debt. Somebody will have to maintain this.`,
    },
    outage: {
      tag: 'SPRINT REVIEW: INCIDENT',
      title: 'Production is down.',
      text: 'Tech debt hit 100%. The postmortem is scheduled for your vacation.',
    },
    deadline: {
      tag: 'SPRINT REVIEW: MISSED',
      title: 'Missed the deadline.',
      text: `${backlog} ${backlog === 1 ? 'point' : 'points'} left in the backlog. They roll into next sprint. And the next.`,
    },
  }[state.ending ?? 'deadline']

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="gameover-title">
      <span className={`overlay__tag ${won ? 'is-dev' : 'is-mgr'}`}>{ending.tag}</span>
      <h2 id="gameover-title" className="overlay__title">{ending.title}</h2>
      <p className="overlay__text">{ending.text}</p>
      <p className="overlay__stats">
        {state.round} {state.round === 1 ? 'day' : 'days'} · {wins} rounds won · {losses} lost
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
          <li>Each round is a day of the sprint. You and the manager each play a card; who goes first switches every day.</li>
          <li>The higher-power card lands in full and the other lands at half. Tech debt a card adds always lands in full.</li>
          <li>Your cards burn backlog points and pay down tech debt. The manager’s add scope, cut days and pile on debt.</li>
          <li>Every 25% of tech debt costs your cards 1 power. At 100%, production goes down and you lose.</li>
          <li>Clear the backlog before the sprint runs out of days. Tap any card to see exactly what it does.</li>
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

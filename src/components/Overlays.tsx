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
  const { backlog, debt, daysLeft, burnout } = state.sprint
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
    burnout: {
      tag: 'SPRINT REVIEW: BURNOUT',
      title: 'Burned out.',
      text: 'Burnout hit 100%. Your LinkedIn now says “Open to work.”',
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
        {state.round} {state.round === 1 ? 'day' : 'days'} · backlog {backlog} · tech debt {debt}% · burnout {burnout}%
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
          <li>Each round is a day of the sprint. You and the manager each play a card. The manager goes first on day one, then it switches every day.</li>
          <li>Both cards apply in full. Each one changes the backlog, tech debt and your burnout by the amounts shown on it.</li>
          <li>Your cards mostly burn backlog and pay down tech debt. The manager’s mostly add scope and pile on debt.</li>
          <li>If tech debt reaches 100%, production goes down and you lose. If your burnout reaches 100%, you burn out and lose.</li>
          <li>Character cards (gold outline) stay on the board once played and repeat their changes every day, until an elimination card takes them off for good.</li>
          <li>On your turn you can trash a card from your hand and draw a new one, as often as you like. It doesn’t use up your play, but each one adds 10% burnout.</li>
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

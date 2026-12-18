import { DEBT_PER_PENALTY, MAX_DEBT, SPRINT_DAYS, START_BACKLOG } from '../game/engine'
import type { ActiveEffect, RoundRecord, Sprint } from '../game/types'

interface SprintBarProps {
  sprint: Sprint
  /** Day number (the round). */
  day: number
  /** The round that just finished, if any: its changes float up from each column. */
  lastRound: RoundRecord | null
  effects: ActiveEffect[]
}

const signed = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`)

/** A change label that floats up out of a column once, when a round resolves. */
function Delta({ round, value, text, good }: { round: number; value: number; text: string; good: boolean }) {
  if (!value) return null
  return (
    <span key={round} className={`delta ${good ? 'delta--good' : 'delta--bad'}`} aria-hidden="true">
      {text}
    </span>
  )
}

/** Under the manager's row, above the table: backlog, tech debt and sprint days, plus active effects. */
export function SprintBar({ sprint, day, lastRound, effects }: SprintBarProps) {
  const { backlog, debt, daysLeft } = sprint
  const done = Math.round((1 - backlog / START_BACKLOG) * 100)
  const penalty = Math.floor(debt / DEBT_PER_PENALTY)
  const debtLevel = debt >= 75 ? 'is-danger' : debt >= 50 ? 'is-warn' : ''
  const d = lastRound?.delta
  const round = lastRound?.round ?? 0

  return (
    <section className="sprint" aria-label="Sprint">
      <div className="sprint__cols">
        <div className="stat">
          <span className="stat__label">Backlog</span>
          <span className="stat__value">{backlog}<small> pts</small></span>
          <div className="stat__bar" role="meter" aria-label="Backlog points left" aria-valuemin={0} aria-valuemax={START_BACKLOG} aria-valuenow={backlog}>
            <div className="stat__fill stat__fill--backlog" style={{ width: `${Math.min(100, (backlog / START_BACKLOG) * 100)}%` }} />
          </div>
          <span className="stat__sub">{Math.max(0, done)}% done</span>
          {d && <Delta round={round} value={d.backlog} text={`${signed(d.backlog)} pts`} good={d.backlog < 0} />}
        </div>

        <div className={`stat ${debtLevel}`}>
          <span className="stat__label">Tech debt</span>
          <span className="stat__value stat__value--debt">{debt}%</span>
          <div className="stat__bar" role="meter" aria-label="Tech debt" aria-valuemin={0} aria-valuemax={MAX_DEBT} aria-valuenow={debt}>
            <div className="stat__fill stat__fill--debt" style={{ width: `${(debt / MAX_DEBT) * 100}%` }} />
          </div>
          <span className="stat__sub stat__sub--debt">{penalty > 0 ? `−${penalty} power` : 'No penalty'}</span>
          {d && <Delta round={round} value={d.debt} text={`${signed(d.debt)}%`} good={d.debt < 0} />}
        </div>

        <div className="stat">
          <span className="stat__label">Sprint</span>
          <span className="stat__value">{daysLeft}<small> {daysLeft === 1 ? 'day' : 'days'} left</small></span>
          <div className="pips" role="meter" aria-label="Days left in the sprint" aria-valuemin={0} aria-valuemax={SPRINT_DAYS} aria-valuenow={daysLeft}>
            {Array.from({ length: SPRINT_DAYS }, (_, i) => (
              <span key={i} className={`pip ${i >= SPRINT_DAYS - daysLeft ? 'is-left' : ''}`} />
            ))}
          </div>
          <span className="stat__sub">Day {Math.min(day, SPRINT_DAYS)}</span>
          {d && <Delta round={round} value={d.days} text={`${signed(d.days)} ${Math.abs(d.days) === 1 ? 'day' : 'days'}`} good={d.days > 0} />}
        </div>
      </div>

      {effects.length > 0 && (
        <ul className="chips" aria-label="Active effects">
          {effects.map((e) => (
            <li key={e.uid} className={`chip chip--${e.owner}`} title={e.description} aria-label={`${e.name}: ${e.description}, ${e.roundsLeft} more ${e.roundsLeft === 1 ? 'day' : 'days'}`}>
              {e.name} · {e.roundsLeft} left
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

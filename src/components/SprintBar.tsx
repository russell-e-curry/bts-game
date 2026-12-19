import { DEBT_PER_PENALTY } from '../game/engine'
import type { RoundRecord, Sprint } from '../game/types'

interface SprintBarProps {
  sprint: Sprint
  /** The round that just finished, if any: its changes float up from each column. */
  lastRound: RoundRecord | null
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

/**
 * Under the manager's row, above the table: backlog, tech debt and sprint days.
 * Just a name and a value each, to leave the screen to the cards.
 */
export function SprintBar({ sprint, lastRound }: SprintBarProps) {
  const { backlog, debt, daysLeft } = sprint
  const debtLevel = debt >= 75 ? 'is-danger' : debt >= 50 ? 'is-warn' : ''
  const penalty = Math.floor(debt / DEBT_PER_PENALTY)
  const d = lastRound?.delta
  const round = lastRound?.round ?? 0

  return (
    <section className="sprint" aria-label="Sprint">
      <div className="stat" aria-label={`Backlog: ${backlog} points left`}>
        <span className="stat__label">Backlog</span>
        <span className="stat__value">{backlog}<small> pts</small></span>
        {d && <Delta round={round} value={d.backlog} text={`${signed(d.backlog)} pts`} good={d.backlog < 0} />}
      </div>
      <div className={`stat ${debtLevel}`} aria-label={`Tech debt: ${debt}%${penalty ? `, your cards have −${penalty} power` : ''}`}>
        <span className="stat__label">Tech debt</span>
        <span className="stat__value stat__value--debt">{debt}%</span>
        {d && <Delta round={round} value={d.debt} text={`${signed(d.debt)}%`} good={d.debt < 0} />}
      </div>
      <div className="stat" aria-label={`Sprint: ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`}>
        <span className="stat__label">Sprint</span>
        <span className="stat__value">{daysLeft}<small> {daysLeft === 1 ? 'day' : 'days'} left</small></span>
        {d && <Delta round={round} value={d.days} text={`${signed(d.days)} ${Math.abs(d.days) === 1 ? 'day' : 'days'}`} good={d.days > 0} />}
      </div>
    </section>
  )
}

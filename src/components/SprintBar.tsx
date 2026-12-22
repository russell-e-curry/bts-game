import { BURNOUT_PER_DISCARD } from '../game/engine'
import type { RoundRecord, Sprint } from '../game/types'

interface SprintBarProps {
  sprint: Sprint
  /** The round that just finished, if any: its changes float up from each column. */
  lastRound: RoundRecord | null
  /** Your discards so far: each one flashes its burnout cost on the Burnout column. */
  discards: number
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
 * Under the manager's row, above the table: backlog, tech debt, your burnout and sprint days.
 * Just a name and a value each, to leave the screen to the cards.
 */
export function SprintBar({ sprint, lastRound, discards }: SprintBarProps) {
  const { backlog, debt, daysLeft, burnout } = sprint
  // Debt and burnout get louder as they get dangerous: amber from 50%, red from 75%.
  const level = (n: number) => (n >= 75 ? 'is-danger' : n >= 50 ? 'is-warn' : '')
  const d = lastRound?.delta
  const round = lastRound?.round ?? 0

  return (
    <section className="sprint" aria-label="Sprint">
      <div className="stat" aria-label={`Backlog: ${backlog} points left`}>
        <span className="stat__label">Backlog</span>
        <span className="stat__value">{backlog}<small> pts</small></span>
        {d && <Delta round={round} value={d.backlog} text={`${signed(d.backlog)} pts`} good={d.backlog < 0} />}
      </div>
      <div className={`stat ${level(debt)}`} aria-label={`Tech debt: ${debt}%`}>
        <span className="stat__label">Tech debt</span>
        <span className="stat__value stat__value--level">{debt}%</span>
        {d && <Delta round={round} value={d.debt} text={`${signed(d.debt)}%`} good={d.debt < 0} />}
      </div>
      <div className={`stat ${level(burnout)}`} aria-label={`Burnout: ${burnout}%`}>
        <span className="stat__label">Burnout</span>
        <span className="stat__value stat__value--level">{burnout}%</span>
        {d && <Delta round={round} value={d.burnout} text={`${signed(d.burnout)}%`} good={d.burnout < 0} />}
        {discards > 0 && <Delta round={-discards} value={BURNOUT_PER_DISCARD} text={`+${BURNOUT_PER_DISCARD}%`} good={false} />}
      </div>
      <div className="stat" aria-label={`Sprint: ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`}>
        <span className="stat__label">Sprint</span>
        <span className="stat__value">{daysLeft}<small> {daysLeft === 1 ? 'day' : 'days'}</small></span>
        {d && <Delta round={round} value={d.days} text={`${signed(d.days)} ${Math.abs(d.days) === 1 ? 'day' : 'days'}`} good={d.days > 0} />}
      </div>
    </section>
  )
}

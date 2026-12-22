import type { CardDef, Impact } from '../game/types'

const signed = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`)

export interface ImpactTag {
  text: string
  /** Good for you: burns backlog, pays down debt, adds days, or eases burnout. */
  good: boolean
}

/** Short labels for what a card does to the sprint, e.g. "−25 pts", "+40% debt". */
export function impactTags(impact: Required<Impact>): ImpactTag[] {
  const tags: ImpactTag[] = []
  if (impact.backlog) tags.push({ text: `${signed(impact.backlog)} pts`, good: impact.backlog < 0 })
  if (impact.debt) tags.push({ text: `${signed(impact.debt)}% debt`, good: impact.debt < 0 })
  if (impact.days) tags.push({ text: `${signed(impact.days)} ${Math.abs(impact.days) === 1 ? 'day' : 'days'}`, good: impact.days > 0 })
  if (impact.burnout) tags.push({ text: `${signed(impact.burnout)}% burnout`, good: impact.burnout < 0 })
  return tags
}

/** "−25 backlog · +40% debt": the same, as one line of text. */
export function describeImpact(impact: Required<Impact>): string {
  const parts: string[] = []
  if (impact.backlog) parts.push(`${signed(impact.backlog)} backlog`)
  if (impact.debt) parts.push(`${signed(impact.debt)}% tech debt`)
  if (impact.days) parts.push(`${signed(impact.days)} ${Math.abs(impact.days) === 1 ? 'day' : 'days'}`)
  if (impact.burnout) parts.push(`${signed(impact.burnout)}% burnout`)
  return parts.join(' · ')
}

/** What an elimination card takes off the board, e.g. "DevOps Guy", or the other side's latest character. */
export function eliminationTarget(def: CardDef): string | null {
  const e = def.eliminates
  if (!e) return null
  if (e.kind === 'named') return e.name
  return def.side === 'dev' ? 'the manager’s latest character' : 'your latest character'
}

/** One line saying what a card does: "Eliminates DevOps Guy", or "−25 backlog · +40% tech debt". */
export function describeCard(def: CardDef): string {
  const target = eliminationTarget(def)
  if (target) return `Eliminates ${target}`
  return describeImpact(def.impact) || 'No effect on the sprint'
}

/** For an elimination card in your hand whose target isn't in play: "The Consultants is not on the board". */
export function notOnBoardMessage(def: CardDef): string | null {
  const e = def.eliminates
  if (!e) return null
  return e.kind === 'named' ? `The ${e.name} is not on the board` : 'The manager has no character on the board'
}

import type { Impact } from '../game/types'

const signed = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`)

export interface ImpactTag {
  text: string
  /** Good for you: burns backlog, pays down debt, or adds days. */
  good: boolean
}

/** Short labels for what a card does to the sprint, e.g. "−25 pts", "+40% debt". */
export function impactTags(impact: Required<Impact>): ImpactTag[] {
  const tags: ImpactTag[] = []
  if (impact.backlog) tags.push({ text: `${signed(impact.backlog)} pts`, good: impact.backlog < 0 })
  if (impact.debt) tags.push({ text: `${signed(impact.debt)}% debt`, good: impact.debt < 0 })
  if (impact.days) tags.push({ text: `${signed(impact.days)} ${Math.abs(impact.days) === 1 ? 'day' : 'days'}`, good: impact.days > 0 })
  return tags
}

/** "−25 backlog · +40% debt": the same, as one line of text. */
export function describeImpact(impact: Required<Impact>): string {
  const parts: string[] = []
  if (impact.backlog) parts.push(`${signed(impact.backlog)} backlog`)
  if (impact.debt) parts.push(`${signed(impact.debt)}% tech debt`)
  if (impact.days) parts.push(`${signed(impact.days)} ${Math.abs(impact.days) === 1 ? 'day' : 'days'}`)
  return parts.join(' · ')
}

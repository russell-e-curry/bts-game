import type { ButtonHTMLAttributes, CSSProperties, SyntheticEvent } from 'react'
import { CARD_BACKS } from '../game/catalog'
import { cardDef } from '../game/engine'
import type { CardInstance, Side } from '../game/types'
import { describeCard, eliminationTarget, impactTags } from '../lib/impact'
import { SkullIcon } from './icons'

interface CardProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  card: CardInstance
  side: Side
  variant: 'hand' | 'table' | 'mini'
  lifted?: boolean
  /** An eliminated character (shown in the history): faded out. */
  eliminated?: boolean
  /** A character on the board (shown in the history): glows, because its changes repeat every day. */
  live?: boolean
  label?: string
}

/**
 * Card face, in three rows:
 *   top     title
 *   middle  card art (cropped to fit), with what the card does to the sprint on it
 *   bottom  description
 * History cards (variant "mini") use the same face and size as table cards.
 */
export function Card({ card, side, variant, lifted, live, eliminated, label, className, style, ...rest }: CardProps) {
  const def = cardDef(card)
  const target = eliminationTarget(def)
  // An elimination card shows its target instead of numbers: good for you if it's yours.
  const tags = target ? [{ text: `✕ ${def.eliminates?.kind === 'named' ? target : 'Latest character'}`, good: side === 'dev' }] : impactTags(def.impact)
  const classes = [
    'card',
    `card--${variant}`,
    `card--${side}`,
    lifted && 'is-lifted',
    def.character && 'is-character',
    live && 'is-active',
    eliminated && 'is-eliminated',
    className,
  ].filter(Boolean).join(' ')

  const ariaLabel = label ?? `${side === 'dev' ? 'Your' : 'The manager’s'} card: ${def.title}. ${describeCard(def)}${eliminated ? ' (eliminated)' : ''}. ${def.text}`

  return (
    <button type="button" className={classes} aria-label={ariaLabel} style={live ? { ...style, ...glowTiming(card.uid) } : style} {...rest}>
      <span className="card__top">
        <span className="card__title">{def.title}</span>
        {def.eliminates && <SkullIcon className="card__skull" />}
      </span>
      <span className="card__art">
        <img src={def.image} alt="" draggable={false} decoding="async" onError={showBack(side)} />
        {tags.length > 0 && (
          <span className="card__tags" aria-hidden="true">
            {tags.map((t) => (
              <span key={t.text} className={`card__tag ${t.good ? 'is-good' : 'is-bad'}`}>{t.text}</span>
            ))}
          </span>
        )}
      </span>
      <span className="card__bottom">
        <span className="card__text">{def.text}</span>
      </span>
    </button>
  )
}

/** If a card's art hasn't been made yet, show the card back instead of a broken image. */
export function showBack(side: Side) {
  return (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget
    if (!img.src.endsWith(CARD_BACKS[side])) img.src = CARD_BACKS[side]
  }
}

/**
 * Each glowing card gets its own pulse speed and starting point (from its uid), so two characters on
 * the board never pulse in step.
 */
function glowTiming(uid: number): CSSProperties {
  const spread = (uid * 0.618034) % 1 // golden-ratio steps: well spread out even for nearby uids
  const duration = 2.1 + spread * 0.8 // 2.1–2.9 s
  return { '--glow-dur': `${duration.toFixed(2)}s`, '--glow-delay': `-${(spread * duration).toFixed(2)}s` } as CSSProperties
}

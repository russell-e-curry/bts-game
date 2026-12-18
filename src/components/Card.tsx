import type { ButtonHTMLAttributes } from 'react'
import { cardDef } from '../game/engine'
import type { CardInstance, Side } from '../game/types'

interface CardProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  card: CardInstance
  side: Side
  variant: 'hand' | 'table' | 'mini'
  /** Power to show, including bonuses. */
  power: number
  lifted?: boolean
  winner?: boolean
  /** The card started an effect that is still running. */
  live?: boolean
  label?: string
}

/**
 * Card face, in three rows:
 *   top     title
 *   middle  card art (cropped to fit), with the power badge on it
 *   bottom  rules text
 * Mini cards (history strip) show the art and power with the title underneath.
 */
export function Card({ card, side, variant, power, lifted, winner, live, label, className, ...rest }: CardProps) {
  const def = cardDef(card)
  const bonus = power - def.power
  const classes = [
    'card',
    `card--${variant}`,
    `card--${side}`,
    lifted && 'is-lifted',
    winner && 'is-winner',
    className,
  ].filter(Boolean).join(' ')

  const ariaLabel = label ?? `${side === 'dev' ? 'Your' : 'Gary’s'} card: ${def.title}, power ${power}. ${def.text}`

  if (variant === 'mini') {
    return (
      <button type="button" className={classes} aria-label={ariaLabel} {...rest}>
        <span className="card__art">
          <img src={def.image} alt="" draggable={false} decoding="async" />
          <span className="card__badge">{power}</span>
          {live && <span className="card__live" aria-hidden="true" />}
        </span>
        <span className="card__title">{def.title}</span>
      </button>
    )
  }

  return (
    <button type="button" className={classes} aria-label={ariaLabel} {...rest}>
      <span className="card__top">
        <span className="card__title">{def.title}</span>
      </span>
      <span className="card__art">
        <img src={def.image} alt="" draggable={false} decoding="async" />
        <span className="card__badge">{power}</span>
        {bonus !== 0 && <span className="card__bonus">{bonus > 0 ? `+${bonus}` : bonus}</span>}
      </span>
      <span className="card__bottom">
        <span className="card__text">{def.text}</span>
      </span>
    </button>
  )
}

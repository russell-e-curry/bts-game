import { CARD_BACKS } from '../game/cards'
import { MAX_HP } from '../game/engine'
import type { ActiveEffect, Side } from '../game/types'
import { Deck } from './Deck'

interface PlayerBarProps {
  side: Side
  hp: number
  effects: ActiveEffect[]
  /** Cards left in this player's draw pile. */
  deckCount: number
  /** Gary's face-down hand size. */
  cardsInHand?: number
}

export function PlayerBar({ side, hp, effects, deckCount, cardsInHand }: PlayerBarProps) {
  const name = side === 'dev' ? 'You' : 'Gary'
  const label = side === 'dev' ? 'Sanity' : 'Patience'
  const pct = `${Math.max(0, (hp / MAX_HP) * 100)}%`

  return (
    <section className={`pbar pbar--${side}`} aria-label={side === 'dev' ? 'You' : 'Your manager'}>
      <div className="pbar__row">
        <Deck image={CARD_BACKS[side]} count={deckCount} label={side === 'dev' ? 'Your deck' : 'Gary’s deck'} />
        <div className="pbar__main">
          <div className="pbar__head">
            <span className="pbar__name">
              {name} <span className="pbar__label">· {label}</span>
            </span>
            <span className="pbar__hp">{hp}/{MAX_HP}</span>
          </div>
          <div className="meter" role="meter" aria-label={`${name} ${label.toLowerCase()}`} aria-valuemin={0} aria-valuemax={MAX_HP} aria-valuenow={hp}>
            <div className="meter__fill" style={{ width: pct }} />
          </div>
        </div>
        {cardsInHand !== undefined && (
          <div className="backs" role="img" aria-label={`Gary is holding ${cardsInHand} cards`}>
            {Array.from({ length: cardsInHand }, (_, i) => (
              <img key={i} className="back" src={CARD_BACKS.mgr} alt="" draggable={false} style={{ transform: `rotate(${(i - (cardsInHand - 1) / 2) * 6}deg)` }} />
            ))}
          </div>
        )}
      </div>
      {effects.length > 0 && (
        <ul className="chips" aria-label={`${name}: active effects`}>
          {effects.map((e) => (
            <li key={e.uid} className={`chip chip--${side}`} title={e.description} aria-label={`${e.name}: ${e.description}, ${e.roundsLeft} more ${e.roundsLeft === 1 ? 'round' : 'rounds'}`}>
              {e.name} · {e.roundsLeft} left
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

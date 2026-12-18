interface DeckProps {
  image: string
  /** Cards left to draw. */
  count: number
  label: string
}

/** A small stack of card backs, like sts-game's deck, with a cards-left count. */
export function Deck({ image, count, label }: DeckProps) {
  return (
    <div className="deck" role="img" aria-label={`${label}, ${count} ${count === 1 ? 'card' : 'cards'} left`}>
      <img className="deck__card deck__card--3" src={image} alt="" draggable={false} />
      <img className="deck__card deck__card--2" src={image} alt="" draggable={false} />
      <img className="deck__card deck__card--1" src={image} alt="" draggable={false} />
      <span className="deck__count" aria-hidden="true">{count}</span>
    </div>
  )
}

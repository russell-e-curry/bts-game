interface DeckProps {
  image: string
  label: string
}

/** A small stack of card backs, like sts-game's deck. */
export function Deck({ image, label }: DeckProps) {
  return (
    <div className="deck" role="img" aria-label={label}>
      <img className="deck__card deck__card--3" src={image} alt="" draggable={false} />
      <img className="deck__card deck__card--2" src={image} alt="" draggable={false} />
      <img className="deck__card deck__card--1" src={image} alt="" draggable={false} />
    </div>
  )
}

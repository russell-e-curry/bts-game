import { CARD_BACKS } from '../game/catalog'
import type { CardInstance } from '../game/types'
import { Deck } from './Deck'
import { MenuIcon } from './icons'

interface ManagerRowProps {
  /** The manager's hand. Shown face down; each back carries its card's uid so the flip can start from it. */
  hand: CardInstance[]
  deckCount: number
  onMenu: () => void
}

/** Top of the screen: the manager's deck, his face-down hand, and the menu button. */
export function ManagerRow({ hand, deckCount, onMenu }: ManagerRowProps) {
  return (
    <header className="topbar">
      <Deck image={CARD_BACKS.mgr} count={deckCount} label="Manager’s deck" />
      <div className="mhand" role="img" aria-label={`The manager is holding ${hand.length} ${hand.length === 1 ? 'card' : 'cards'}`}>
        {hand.map((c) => (
          <img key={c.uid} className="mhand__card" src={CARD_BACKS.mgr} alt="" draggable={false} data-mgr-back={c.uid} />
        ))}
      </div>
      <button type="button" className="icon-btn" aria-label="Menu" onClick={onMenu}>
        <MenuIcon />
      </button>
    </header>
  )
}

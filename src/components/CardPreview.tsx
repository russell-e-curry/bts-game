import { useEffect, useRef } from 'react'
import { cardDef } from '../game/engine'
import type { ActiveEffect, CardDef } from '../game/types'
import { describeImpact } from '../lib/impact'
import type { PeekTarget } from '../lib/peek'
import { showBack } from './Card'

interface CardPreviewProps {
  target: PeekTarget
  pinned: boolean
  canPlay: boolean
  effects: ActiveEffect[]
  onPlay: () => void
  onClose: () => void
}

export function CardPreview({ target, pinned, canPlay, effects, onPlay, onClose }: CardPreviewProps) {
  const def = cardDef(target.card)
  const closeRef = useRef<HTMLButtonElement>(null)
  const live = effects.find((e) => e.sourceUid === target.card.uid)
  const category = typeof def.data.category === 'string' ? def.data.category.toUpperCase() : ''
  const later = notInPlayYet(def)

  useEffect(() => {
    if (!pinned) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pinned, onClose])

  const owner = target.side === 'dev' ? 'YOUR CARD' : 'MANAGER’S CARD'
  const note = target.record ? `Played on day ${target.record.round}` : ''

  return (
    <div
      className={`peek ${pinned ? 'peek--pinned' : 'peek--hover'} ${target.source === 'hand' ? 'peek--hand' : ''}`}
      role={pinned ? 'dialog' : undefined}
      aria-modal={pinned || undefined}
      aria-label={pinned ? def.title : undefined}
      aria-hidden={pinned ? undefined : true}
    >
      <article className={`bigcard bigcard--${target.side}`}>
        <header className="bigcard__top">
          <div className="bigcard__meta">
            <span>{target.source === 'history' ? `${owner} · PLAYED` : owner}</span>
            <span className="bigcard__meta-muted">{category}</span>
          </div>
          <div className="bigcard__head">
            <h2 className="bigcard__title">{def.title}</h2>
          </div>
        </header>
        <div className="bigcard__art">
          <img src={def.image} alt="" draggable={false} onError={showBack(target.side)} />
        </div>
        <footer className="bigcard__bottom">
          <p className="bigcard__text">{def.text}</p>
          <p className="bigcard__note bigcard__note--impact">{describeImpact(def.impact) || 'No effect on the sprint'}</p>
          {note && <p className="bigcard__note">{note}</p>}
          {live && <p className="bigcard__note bigcard__note--live">Still active · {live.roundsLeft} {live.roundsLeft === 1 ? 'day' : 'days'} left</p>}
          {later && <p className="bigcard__flavor">Not in the rules yet: {later}</p>}
        </footer>
      </article>
      {/* The buttons are always laid out, so pinning a hovered card doesn't move it; they only work once pinned. */}
      <div className="peek__actions" aria-hidden={pinned ? undefined : true}>
        <button ref={closeRef} type="button" className="btn btn--ghost" onClick={onClose} tabIndex={pinned ? undefined : -1}>
          Close
        </button>
        {canPlay && (
          <button type="button" className="btn btn--dev btn--wide" onClick={onPlay} tabIndex={pinned ? undefined : -1}>
            Play card
          </button>
        )}
      </div>
    </div>
  )
}

/** The parts of a card's JSON the rules don't use yet, so they're visible while playtesting. */
function notInPlayYet(def: CardDef): string {
  const d = def.data
  const parts: string[] = []
  const signed = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`)
  if (typeof d.action === 'string' && d.action !== 'One Time') parts.push(d.action)
  if (typeof d.burnout === 'number') parts.push(`${signed(d.burnout)} burnout`)
  if (typeof d.milestones === 'number') parts.push(`${signed(d.milestones)} milestones`)
  if (typeof d.storyPoints === 'number') parts.push(`${d.storyPoints} story ${d.storyPoints === 1 ? 'point' : 'points'}`)
  return parts.join(' · ')
}

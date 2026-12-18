import { useEffect, useRef } from 'react'
import { ability, cardDef } from '../game/engine'
import type { ActiveEffect, Impact } from '../game/types'
import type { PeekTarget } from '../lib/peek'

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
  const linger = ability(def, 'lingering')?.effect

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
  let note = ''
  if (target.source === 'hand') note = target.power !== def.power ? `Played now: power ${target.power}` : ''
  else if (target.record) {
    const r = target.record
    const outcome = r.winner === target.side ? 'won' : r.winner ? 'lost' : 'tied'
    note = `Round ${r.round}: played at power ${target.power}, ${outcome}`
  } else if (target.power !== def.power) note = `This round: power ${target.power}`

  return (
    <div
      className={`peek ${pinned ? 'peek--pinned' : 'peek--hover'}`}
      role={pinned ? 'dialog' : undefined}
      aria-modal={pinned || undefined}
      aria-label={pinned ? def.title : undefined}
      aria-hidden={pinned ? undefined : true}
    >
      <article className={`bigcard bigcard--${target.side}`}>
        <header className="bigcard__top">
          <div className="bigcard__meta">
            <span>{target.source === 'history' ? `${owner} · PLAYED` : owner}</span>
            <span className="bigcard__meta-muted">POWER</span>
          </div>
          <div className="bigcard__head">
            <h2 className="bigcard__title">{def.title}</h2>
            <span className="bigcard__power">{def.power}</span>
          </div>
        </header>
        <div className="bigcard__art">
          <img src={def.image} alt="" draggable={false} />
        </div>
        <footer className="bigcard__bottom">
          <p className="bigcard__text">{def.text}</p>
          <p className="bigcard__note bigcard__note--impact">{describeImpact(def.impact) || 'No effect on the sprint'}</p>
          {linger && <p className="bigcard__note">For {linger.rounds} days: {linger.description}</p>}
          {note && <p className="bigcard__note">{note}</p>}
          {live && <p className="bigcard__note bigcard__note--live">Still active · {live.roundsLeft} {live.roundsLeft === 1 ? 'round' : 'rounds'} left</p>}
          <p className="bigcard__flavor">{def.flavor}</p>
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

/** "−14 backlog · +25% debt · −2 days": what a card does when it wins (half when it loses). */
function describeImpact(impact: Impact): string {
  const signed = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`)
  const parts: string[] = []
  if (impact.backlog) parts.push(`${signed(impact.backlog)} backlog`)
  if (impact.debt) parts.push(`${signed(impact.debt)}% debt`)
  if (impact.days) parts.push(`${signed(impact.days)} ${Math.abs(impact.days) === 1 ? 'day' : 'days'}`)
  return parts.join(' · ')
}

import { useEffect, useRef } from 'react'
import { cardDef } from '../game/engine'
import type { ActiveEffect, CardDef } from '../game/types'
import { describeImpact } from '../lib/impact'
import type { PeekTarget } from '../lib/peek'
import { showBack } from './Card'
import { TrashIcon } from './icons'

interface CardPreviewProps {
  target: PeekTarget
  pinned: boolean
  canPlay: boolean
  /** Whether the trash button shows: your move, and today's discard not used yet. */
  canDiscard: boolean
  effects: ActiveEffect[]
  onPlay: () => void
  onDiscard: () => void
  onClose: () => void
}

export function CardPreview({ target, pinned, canPlay, canDiscard, effects, onPlay, onDiscard, onClose }: CardPreviewProps) {
  const def = cardDef(target.card)
  const closeRef = useRef<HTMLButtonElement>(null)
  const live = effects.find((e) => e.sourceUid === target.card.uid)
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

  const note = target.record ? `Played on day ${target.record.round}` : ''

  return (
    <div
      className={`peek ${target.source === 'hand' ? 'peek--hand' : 'peek--played'}`}
      role={pinned ? 'dialog' : undefined}
      aria-modal={pinned || undefined}
      aria-label={pinned ? def.title : undefined}
      aria-hidden={pinned ? undefined : true}
    >
      <article className={`bigcard bigcard--${target.side}`}>
        {/* Just the title on top. (Card categories aren't part of the game for now.) */}
        <header className="bigcard__top">
          <h2 className="bigcard__title">{def.title}</h2>
        </header>
        <div className="bigcard__art">
          <img src={def.image} alt="" draggable={false} onError={showBack(target.side)} />
        </div>
        <footer className="bigcard__bottom">
          <p className="bigcard__text">{def.text}</p>
          {/* What the card does, as tiles at the bottom of the card; explanations go underneath. */}
          <div className="bigcard__stats" role="group" aria-label={`What this card does: ${describeImpact(def.impact) || 'no effect on the sprint'}${def.character ? ', every day' : ''}`}>
            <StatTile label="Backlog" value={def.impact.backlog} unit=" pts" good={def.impact.backlog < 0} daily={def.character} />
            <StatTile label="Tech debt" value={def.impact.debt} unit="%" good={def.impact.debt < 0} daily={def.character} />
            {def.impact.days !== 0 && (
              <StatTile label="Sprint" value={def.impact.days} unit={Math.abs(def.impact.days) === 1 ? ' day' : ' days'} good={def.impact.days > 0} daily={def.character} />
            )}
          </div>
          <div className="bigcard__notes">
          {note && <p className="bigcard__note">{note}</p>}
          {def.character && (
            <p className="bigcard__note bigcard__note--live">
              {live || target.source === 'table'
                ? 'Character on the board · repeats every day'
                : target.source === 'hand'
                  ? 'Character · stays on the board and repeats every day'
                  : 'Character · no longer on the board'}
            </p>
          )}
          {!def.character && live && <p className="bigcard__note bigcard__note--live">Still active{live.roundsLeft !== null ? ` · ${live.roundsLeft} ${live.roundsLeft === 1 ? 'day' : 'days'} left` : ''}</p>}
          {later && <p className="bigcard__flavor">Not in the rules yet: {later}</p>}
          </div>
        </footer>
      </article>
      {/* On a dark panel under the card: Close, plus Discard and Play for a card in your hand when it's your move. */}
      <div className="peek__actions" aria-hidden={pinned ? undefined : true}>
        <button ref={closeRef} type="button" className="btn btn--ghost" onClick={onClose} tabIndex={pinned ? undefined : -1}>
          Close
        </button>
        {canDiscard && (
          <button type="button" className="btn btn--ghost btn--icon" onClick={onDiscard} aria-label="Discard this card and draw a new one" title="Discard and draw a new card (once a day)">
            <TrashIcon />
          </button>
        )}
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
  if (typeof d.action === 'string' && d.action !== 'One Time' && d.action !== 'Character') parts.push(d.action)
  if (typeof d.burnout === 'number') parts.push(`${signed(d.burnout)} burnout`)
  if (typeof d.milestones === 'number') parts.push(`${signed(d.milestones)} milestones`)
  if (typeof d.storyPoints === 'number') parts.push(`${d.storyPoints} story ${d.storyPoints === 1 ? 'point' : 'points'}`)
  return parts.join(' · ')
}

/** One of the card's numbers, on one line: a label, and the change in green (helps you), red (hurts you) or grey (none). */
function StatTile({ label, value, unit, good, daily }: { label: string; value: number; unit: string; good: boolean; daily: boolean }) {
  const tone = value === 0 ? 'is-none' : good ? 'is-good' : 'is-bad'
  const shown = value === 0 ? '—' : `${value > 0 ? '+' : '−'}${Math.abs(value)}${unit}`
  return (
    <div className={`stat-tile ${tone}`} aria-hidden="true">
      <span className="stat-tile__label">{label}</span>
      <span className="stat-tile__value">
        {shown}
        {daily && value !== 0 && <span className="stat-tile__daily">/day</span>}
      </span>
    </div>
  )
}

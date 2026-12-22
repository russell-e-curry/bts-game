import { useEffect, useRef } from 'react'
import { cardDef } from '../game/engine'
import { describeImpact, eliminationTarget } from '../lib/impact'
import type { PeekTarget } from '../lib/peek'
import { showBack } from './Card'
import { SkullIcon, TrashIcon } from './icons'

interface CardPreviewProps {
  target: PeekTarget
  pinned: boolean
  canPlay: boolean
  /** It's your move but this card can't be played (an elimination whose target isn't in play): Play card is disabled. */
  playBlocked?: boolean
  /** An elimination card whose target isn't in play: says so at the bottom of the card, in place of the Eliminates pill. */
  notOnBoard?: string | null
  /** Whether the trash button shows: on your move (each discard costs burnout). */
  canDiscard: boolean
  onPlay: () => void
  onDiscard: () => void
  onClose: () => void
}

export function CardPreview({ target, pinned, canPlay, playBlocked, notOnBoard, canDiscard, onPlay, onDiscard, onClose }: CardPreviewProps) {
  const def = cardDef(target.card)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!pinned) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pinned, onClose])


  return (
    <div
      className={`peek ${target.source === 'hand' ? 'peek--hand' : 'peek--played'}`}
      role={pinned ? 'dialog' : undefined}
      aria-modal={pinned || undefined}
      aria-label={pinned ? def.title : undefined}
      aria-hidden={pinned ? undefined : true}
    >
      <article className={`bigcard bigcard--${target.side} ${def.character ? 'bigcard--character' : ''}`}>
        {/* Just the title on top. (Card categories aren't part of the game for now.) */}
        <header className="bigcard__top">
          <h2 className="bigcard__title">{def.title}</h2>
          {def.eliminates && <SkullIcon className="bigcard__skull" label="Elimination card" />}
        </header>
        <div className="bigcard__art">
          <img src={def.image} alt="" draggable={false} onError={showBack(target.side)} />
        </div>
        <footer className="bigcard__bottom">
          <p className="bigcard__text">{def.text}</p>
          {/* What the card does, as one row at the bottom of the card. */}
          {notOnBoard ? (
            <p className="bigcard__notice">{notOnBoard}</p>
          ) : eliminationTarget(def) ? (
            // An elimination card says what it takes off the board instead of showing numbers.
            <div className="bigcard__stats" role="group" aria-label={`What this card does: eliminates ${eliminationTarget(def)}`}>
              <div className={`stat-tile stat-tile--wide ${target.side === 'dev' ? 'is-good' : 'is-bad'}`} aria-hidden="true">
                <span className="stat-tile__label">Eliminates</span>
                <span className="stat-tile__value stat-tile__value--name">{eliminationTarget(def)}</span>
              </div>
            </div>
          ) : (
            // Only the numbers the card actually changes get a pill.
            <div className="bigcard__stats" role="group" aria-label={`What this card does: ${describeImpact(def.impact) || 'no effect on the sprint'}${def.character ? ', every day' : ''}`}>
              {def.impact.backlog !== 0 && <StatTile label="Backlog" value={def.impact.backlog} good={def.impact.backlog < 0} />}
              {def.impact.debt !== 0 && <StatTile label="Tech debt" value={def.impact.debt} good={def.impact.debt < 0} />}
              {def.impact.burnout !== 0 && <StatTile label="Burnout" value={def.impact.burnout} good={def.impact.burnout < 0} />}
              {def.impact.days !== 0 && <StatTile label="Sprint" value={def.impact.days} good={def.impact.days > 0} />}
            </div>
          )}
          {/* A character with numbers: they apply again every day it's on the board. */}
          {def.character && !def.eliminates && Object.values(def.impact).some((v) => v !== 0) && (
            <p className="bigcard__daily">Character card, values apply each turn</p>
          )}
        </footer>
      </article>
      {/* On a dark panel under the card: Close, plus Discard and Play for a card in your hand when it's your move. */}
      <div className="peek__actions" aria-hidden={pinned ? undefined : true}>
        <button ref={closeRef} type="button" className="btn btn--ghost" onClick={onClose} tabIndex={pinned ? undefined : -1}>
          Close
        </button>
        {canDiscard && (
          <button type="button" className="btn btn--ghost btn--icon" onClick={onDiscard} aria-label="Discard this card and draw a new one, for 10% burnout" title="Discard and draw a new card (+10% burnout)">
            <TrashIcon />
          </button>
        )}
        {canPlay && (
          <button type="button" className="btn btn--dev btn--wide" onClick={onPlay} tabIndex={pinned ? undefined : -1}>
            Play card
          </button>
        )}
        {!canPlay && playBlocked && (
          // An elimination card can't be played until the manager has played its target.
          <button type="button" className="btn btn--dev btn--wide" disabled>
            Play card
          </button>
        )}
      </div>
    </div>
  )
}

/** One of the card's numbers, on one line: a label, and the signed change in green (helps you) or red (hurts you). */
function StatTile({ label, value, good }: { label: string; value: number; good: boolean }) {
  const tone = value === 0 ? 'is-none' : good ? 'is-good' : 'is-bad'
  const shown = value === 0 ? '—' : `${value > 0 ? '+' : '−'}${Math.abs(value)}`
  return (
    <div className={`stat-tile ${tone}`} aria-hidden="true">
      <span className="stat-tile__label">{label}</span>
      <span className="stat-tile__value">{shown}</span>
    </div>
  )
}

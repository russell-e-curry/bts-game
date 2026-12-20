import { useLayoutEffect, useRef } from 'react'
import { CARD_BACKS } from '../game/catalog'
import { cloneAsShown } from '../lib/ghost'
import type { GameState } from '../game/types'

/** How long the manager's card takes to lift out of his hand, flip and land. */
export const FLIP_MS = 650

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * When the manager plays, his card lifts out of his face-down hand, turns over and lands in his slot.
 *
 * His hand is drawn as card backs marked data-mgr-back="<uid>". After every render we note where
 * each one is; when a card reaches his slot ([data-table-card="mgr"]), a copy with a back and a face
 * starts at that card's last position and animates into the slot while the real card stays hidden.
 */
export function useManagerFlip(state: GameState) {
  const uid = state.table.mgr?.uid
  const backs = useRef(new Map<number, DOMRect>())

  // Runs before the effect below updates the positions, so it still sees where the card was.
  useLayoutEffect(() => {
    if (uid === undefined || reducedMotion()) return
    const from = backs.current.get(uid)
    const target = document.querySelector<HTMLElement>('[data-table-card="mgr"]')
    if (!from || !target) return
    const to = target.getBoundingClientRect()

    const ghost = document.createElement('div')
    ghost.className = 'flip'
    ghost.setAttribute('aria-hidden', 'true')
    Object.assign(ghost.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` })
    const inner = document.createElement('div')
    inner.className = 'flip__inner'
    // Exactly the size and layout of the card in his slot, so nothing jumps when it lands.
    const face = cloneAsShown(target)
    face.removeAttribute('data-table-card')
    face.classList.remove('landed')
    face.classList.add('flip__face')
    const back = document.createElement('img')
    back.src = CARD_BACKS.mgr
    back.alt = ''
    back.className = 'flip__face flip__back'
    inner.append(face, back)
    ghost.append(inner)
    document.body.append(ghost)
    target.style.visibility = 'hidden'

    const dx = from.left - to.left
    const dy = from.top - to.top
    const sx = from.width / to.width
    const sy = from.height / to.height
    const timing = { duration: FLIP_MS, easing: 'cubic-bezier(0.3, 0, 0.2, 1)', fill: 'forwards' as const }
    const move = ghost.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
        // Lift: a little below the hand and already larger, mid-turn.
        { transform: `translate(${dx * 0.55}px, ${dy * 0.55 + 18}px) scale(${(sx + 1) / 2}, ${(sy + 1) / 2})`, offset: 0.45 },
        { transform: 'none' },
      ],
      timing,
    )
    const turn = inner.animate([{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: 0.15 }, { transform: 'rotateY(0deg)' }], timing)

    let done = false
    const finish = () => {
      if (done) return
      done = true
      ghost.remove()
      target.style.visibility = ''
    }
    Promise.all([move.finished, turn.finished]).then(finish, finish)
    return () => {
      move.cancel()
      turn.cancel()
      finish()
    }
  }, [uid])

  // Remember where each face-down card is, for the next play.
  useLayoutEffect(() => {
    const next = new Map<number, DOMRect>()
    document.querySelectorAll<HTMLElement>('[data-mgr-back]').forEach((el) => next.set(Number(el.dataset.mgrBack), el.getBoundingClientRect()))
    backs.current = next
  })
}

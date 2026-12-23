import { useLayoutEffect, useRef } from 'react'
import { CARD_BACKS } from '../game/catalog'
import type { GameState } from '../game/types'

/** Lets the trashed card mostly dissolve first (see lib/disintegrate.ts). */
export const DRAW_DELAY_MS = 400
/** How long the new card takes to fly in, turn over and drop into its slot. */
export const DRAW_MS = 800

/** When the card turns over, and when it hangs above its slot, as fractions of the flight. */
const TURN = 0.35
const ABOVE = 0.6

/**
 * After you trash a card, its replacement flies in face down from the bottom-right edge, turns over
 * above your hand, and drops into the slot the trashed card left.
 *
 * This moves the real card (found by data-hand-card="<uid>"), not a copy, so it still lands in the
 * right place if the hand changes on the way.
 */
export function useDrawIn(state: GameState) {
  const { discards } = state
  const hand = state.players.dev.hand
  const last = useRef({ discards, uids: hand.map((c) => c.uid) })

  useLayoutEffect(() => {
    const before = last.current
    last.current = { discards, uids: hand.map((c) => c.uid) }
    // Only when the count goes up: a new game sets it back to 0.
    if (discards <= before.discards) return
    const drawn = hand.find((c) => !before.uids.includes(c.uid))
    const el = drawn && document.querySelector<HTMLElement>(`[data-hand-card="${drawn.uid}"]`)
    if (el) flyIn(el)
  }, [discards, hand])
}

function flyIn(el: HTMLElement) {
  const app = el.closest('.app')
  if (!app || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const rect = el.getBoundingClientRect()
  const edge = app.getBoundingClientRect()
  // Starts just past the right edge, where .app clips it.
  const dx = edge.right - rect.left + 30
  // Where it turns over: partway along, but always fully on screen, so its back gets seen.
  const turnX = Math.min(dx * 0.4, edge.right - rect.right - 6)
  // High enough to clear the neighbouring cards.
  const up = -(rect.height + 10)

  const back = document.createElement('img')
  back.src = CARD_BACKS.dev
  back.alt = ''
  back.className = 'card__back'
  el.append(back)

  const at = (x: number, y: number, tilt: number, turn: number) =>
    `translate(${x}px, ${y}px) rotate(${tilt}deg) perspective(900px) rotateY(${turn}deg)`
  const timing = { duration: DRAW_MS, delay: DRAW_DELAY_MS, fill: 'backwards' as const }

  const flight = el.animate(
    [
      { transform: at(dx, 0, 16, 0), easing: 'ease-in' },
      // Edge on: the back is swapped for the face here.
      { transform: at(turnX, up * 0.8, 6, 90), offset: TURN },
      { transform: at(turnX, up * 0.8, 6, -90), offset: TURN, easing: 'ease-out' },
      { transform: at(0, up, 0, 0), offset: ABOVE, easing: 'ease-in' },
      { transform: at(0, 5, 0, 0), offset: 0.9, easing: 'ease-out' },
      { transform: at(0, 0, 0, 0) },
    ],
    timing,
  )
  // In front of the other cards while it flies, then back to its own place so it drops in between them.
  const own = getComputedStyle(el).zIndex
  el.animate([{ zIndex: 35 }, { zIndex: 35, offset: ABOVE }, { zIndex: own, offset: ABOVE }, { zIndex: own }], timing)
  back.animate([{ opacity: 1 }, { opacity: 1, offset: TURN }, { opacity: 0, offset: TURN }, { opacity: 0 }], { ...timing, fill: 'both' })

  const remove = () => back.remove()
  flight.finished.then(remove, remove)
}

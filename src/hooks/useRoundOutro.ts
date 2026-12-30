import { useEffect, useState } from 'react'
import type { GameState } from '../game/types'
import { cloneAsShown } from '../lib/ghost'

/** Time for the second card's drop-in animation to finish (matches .landed in index.css). */
export const LAND_MS = 250
/** How long your card glows once both cards are down. */
export const GLOW_MS = 1000
/** How long the two cards take to fly into the history strip. */
export const FLY_MS = 550

export type OutroStage = 'glow' | 'fly' | 'done'

export interface Outro {
  round: number
  stage: OutroStage
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Plays the end of a round once both cards are on the table:
 *   1. glow  your card glows for a second
 *   2. fly   both cards fly from the table into their spot in the history strip
 *   3. done  the next round starts (or, if the game is over, the game-over screen shows)
 *
 * Cards are found by data attributes: data-table-card="dev|mgr" on the table and
 * data-hist-card="<round>:<side>" in the history. Each flying card is a copy laid
 * over the page, because the table clips anything that leaves it.
 */
export function useRoundOutro(state: GameState, onNextRound: () => void): Outro | null {
  const [outro, setOutro] = useState<Outro | null>(null)
  const round = state.lastRound?.round
  const finished = state.phase === 'result' || state.phase === 'over'
  const gameOver = state.phase === 'over'

  useEffect(() => {
    if (round === undefined || !finished) {
      setOutro(null)
      return
    }
    let cancelled = false
    const ghosts: HTMLElement[] = []
    const hidden: HTMLElement[] = []
    const animations: Animation[] = []
    setOutro({ round, stage: 'glow' })

    const finish = () => {
      if (cancelled) return
      // The history now shows the real cards, so the flying copies can go.
      ghosts.forEach((g) => g.remove())
      setOutro({ round, stage: 'done' })
      if (!gameOver) onNextRound()
    }

    const timer = setTimeout(() => {
      if (cancelled) return
      setOutro({ round, stage: 'fly' })
      const duration = reducedMotion() ? 0 : FLY_MS

      // Make sure the newest round is in view before measuring where the cards should land.
      const strip = document.querySelector<HTMLElement>('.history__strip')
      if (strip) strip.scrollLeft = strip.scrollWidth

      for (const side of ['mgr', 'dev'] as const) {
        const from = document.querySelector<HTMLElement>(`[data-table-card="${side}"]`)
        const to = document.querySelector<HTMLElement>(`[data-hist-card="${round}:${side}"]`)
        if (!from || !to) continue
        const a = from.getBoundingClientRect()
        const b = to.getBoundingClientRect()

        const ghost = cloneAsShown(from)
        ghost.classList.remove('landed', 'is-glowing')
        ghost.removeAttribute('data-table-card')
        ghost.setAttribute('aria-hidden', 'true')
        Object.assign(ghost.style, {
          position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`,
          margin: '0', zIndex: '50', pointerEvents: 'none', transformOrigin: 'top left',
        })
        document.body.appendChild(ghost)
        ghosts.push(ghost)
        from.style.visibility = 'hidden'
        hidden.push(from)

        animations.push(
          ghost.animate(
            [
              { transform: 'translate(0, 0) scale(1, 1)', opacity: 1 },
              { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${b.width / a.width}, ${b.height / a.height})`, opacity: 0.85 },
            ],
            { duration, easing: 'cubic-bezier(0.45, 0, 0.2, 1)', fill: 'forwards' },
          ),
        )
      }

      Promise.all(animations.map((anim) => anim.finished)).then(finish, () => {})
    }, LAND_MS + GLOW_MS)

    return () => {
      cancelled = true
      clearTimeout(timer)
      animations.forEach((anim) => anim.cancel())
      ghosts.forEach((g) => g.remove())
      hidden.forEach((el) => (el.style.visibility = ''))
    }
  }, [round, finished, gameOver, onNextRound])

  return outro
}

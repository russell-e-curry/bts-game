import { cloneAsShown } from './ghost'

/** How long a trashed card takes to dissolve (same as sts-game). */
export const DISINTEGRATE_MS = 650
const MOTES = 24

/**
 * Dissolve a card where it stands: it blurs, brightens and drifts up while motes of ash float off it.
 * Runs on a copy laid over the page, so the real card can be removed straight away.
 */
export function disintegrate(el: HTMLElement) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const rect = el.getBoundingClientRect()
  const ghost = document.createElement('div')
  ghost.className = 'ash'
  ghost.setAttribute('aria-hidden', 'true')
  Object.assign(ghost.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` })

  const copy = cloneAsShown(el)
  // The preview's tighter spacing on short screens depends on where the card sits, so copy it over.
  const { padding, gap } = getComputedStyle(el)
  Object.assign(copy.style, { padding, gap })
  ghost.append(copy)
  document.body.append(ghost)

  const animations = [
    copy.animate(
      [
        { opacity: 1, filter: 'blur(0) brightness(1)', transform: 'none' },
        { opacity: 0.8, filter: 'blur(1px) brightness(1.2)', offset: 0.4 },
        { opacity: 0, filter: 'blur(7px) brightness(1.5)', transform: 'scale(0.85) translateY(-18px)' },
      ],
      { duration: DISINTEGRATE_MS, easing: 'ease-in', fill: 'forwards' },
    ),
  ]
  for (let i = 0; i < MOTES; i++) {
    const mote = document.createElement('span')
    mote.className = 'ash__mote'
    // Spread evenly across the card, with a random height and drift.
    const x = (i + 0.5) / MOTES
    Object.assign(mote.style, { left: `${x * 100}%`, top: `${5 + Math.random() * 85}%` })
    ghost.append(mote)
    const dx = (x - 0.5) * 60 + (Math.random() - 0.5) * 30
    const dy = -(50 + Math.random() * 60)
    animations.push(
      mote.animate(
        [
          { opacity: 0, transform: 'scale(0.4)' },
          { opacity: 1, offset: 0.25 },
          { opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(1)` },
        ],
        { duration: DISINTEGRATE_MS, delay: Math.random() * 200, easing: 'ease-out', fill: 'backwards' },
      ),
    )
  }
  const remove = () => ghost.remove()
  Promise.all(animations.map((a) => a.finished)).then(remove, remove)
}

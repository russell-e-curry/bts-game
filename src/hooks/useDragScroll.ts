import { useCallback, useRef, type MouseEvent, type PointerEvent, type WheelEvent } from 'react'

/** Pointer travel (px) before a press counts as a drag rather than a click. */
const DRAG_THRESHOLD = 5

/**
 * Horizontal scrolling for a strip:
 * - touch: native swipe (the element just needs overflow-x: auto)
 * - mouse: press and drag; a real drag swallows the click that follows,
 *   so dropping a drag on a card doesn't open it
 * - mouse wheel: vertical wheel scrolls sideways
 */
export function useDragScroll<T extends HTMLElement>(onDragStart?: () => void) {
  const ref = useRef<T>(null)
  const state = useRef({ down: false, moved: false, startX: 0, startScroll: 0, pointerId: -1 })

  const onPointerDown = useCallback((e: PointerEvent<T>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !ref.current) return
    state.current = { down: true, moved: false, startX: e.clientX, startScroll: ref.current.scrollLeft, pointerId: e.pointerId }
  }, [])

  const onPointerMove = useCallback(
    (e: PointerEvent<T>) => {
      const s = state.current
      const el = ref.current
      if (!s.down || !el || e.pointerId !== s.pointerId) return
      // The button was let go somewhere else (say, over a card preview), so this is just the mouse passing over.
      if (!(e.buttons & 1)) {
        s.down = false
        return
      }
      const dx = e.clientX - s.startX
      if (!s.moved && Math.abs(dx) < DRAG_THRESHOLD) return
      if (!s.moved) {
        s.moved = true
        el.setPointerCapture(e.pointerId)
        el.classList.add('is-dragging')
        onDragStart?.()
      }
      el.scrollLeft = s.startScroll - dx
    },
    [onDragStart],
  )

  const end = useCallback((e: PointerEvent<T>) => {
    const s = state.current
    if (!s.down) return
    s.down = false
    const el = ref.current
    if (el?.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
    el?.classList.remove('is-dragging')
  }, [])

  // Swallow the click that ends a drag (capture phase, before the card sees it).
  const onClickCapture = useCallback((e: MouseEvent<T>) => {
    if (state.current.moved) {
      e.preventDefault()
      e.stopPropagation()
      state.current.moved = false
    }
  }, [])

  const onWheel = useCallback((e: WheelEvent<T>) => {
    const el = ref.current
    if (!el || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
    el.scrollLeft += e.deltaY
  }, [])

  /** True while the mouse is down and dragging; use it to ignore hover effects. */
  const isDragging = useCallback(() => state.current.down && state.current.moved, [])

  return {
    ref,
    isDragging,
    handlers: { onPointerDown, onPointerMove, onPointerUp: end, onPointerCancel: end, onClickCapture, onWheel },
  }
}

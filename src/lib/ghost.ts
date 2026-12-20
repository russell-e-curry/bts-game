/**
 * Copy a card element for an animation that runs outside its normal place on the page.
 *
 * A card's size and layout can depend on where it sits (the table sets card sizes, and short tables
 * hide the description through a container query). A copy attached to <body> loses that context,
 * so it would be drawn at a different size and then pop when the real card appears. The copy gets
 * the card's exact size, and anything hidden on the real card is hidden on the copy too.
 */
export function cloneAsShown(el: HTMLElement): HTMLElement {
  const copy = el.cloneNode(true) as HTMLElement
  const rect = el.getBoundingClientRect()
  Object.assign(copy.style, { width: `${rect.width}px`, height: `${rect.height}px`, boxSizing: 'border-box' })
  const originals = el.querySelectorAll<HTMLElement>('*')
  const copies = copy.querySelectorAll<HTMLElement>('*')
  originals.forEach((orig, i) => {
    if (getComputedStyle(orig).display === 'none' && copies[i]) copies[i].style.display = 'none'
  })
  return copy
}

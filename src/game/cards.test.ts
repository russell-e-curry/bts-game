import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { CARDS, CARD_BACKS } from './catalog'

const publicDir = fileURLToPath(new URL('../../public', import.meta.url))

describe('card art', () => {
  // A card without art still plays (it shows the card back); it's listed as a to-do here.
  for (const card of Object.values(CARDS).filter((c) => !c.id.startsWith('test/'))) {
    if (existsSync(publicDir + card.image)) it(`${card.id} has art`, () => {})
    else it.todo(`${card.id} needs art at public${card.image}`)
  }

  it('has both card backs', () => {
    for (const back of Object.values(CARD_BACKS)) expect(existsSync(publicDir + back)).toBe(true)
  })
})

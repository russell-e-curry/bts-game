import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { CARDS, CARD_BACKS } from './cards'

const publicDir = fileURLToPath(new URL('../../public', import.meta.url))

describe('card art', () => {
  it.each(Object.values(CARDS).map((c) => [c.id, c.image]))('%s has an image at %s', (_id, image) => {
    expect(existsSync(publicDir + image)).toBe(true)
  })

  it('has both card backs', () => {
    for (const back of Object.values(CARD_BACKS)) expect(existsSync(publicDir + back)).toBe(true)
  })
})

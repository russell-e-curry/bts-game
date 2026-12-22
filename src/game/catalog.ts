import type { CardDef, Side } from './types'

/**
 * Every card comes from a JSON file in src/content/cards/:
 *   player/<name>.json   your cards
 *   manager/<name>.json  the manager's cards
 * Its art is public/cards/<same folder>/<same name>.webp. Drop a new JSON file in a folder and the
 * card is in that side's deck; there is no list to update.
 *
 * Fields the game uses:
 *   title        shown above the art (required)
 *   description  shown below the art (required)
 *   backlog      change to the backlog when played: negative burns points, positive adds scope
 *   techDebt     change to tech debt (percentage points) when played
 *   days         change to the days left in the sprint when played
 *   burnout      change to your burnout (percentage points) when played, whichever side's card it is
 *   action       "Character": the card stays on the board once played, and its changes repeat every day
 *                "Eliminate" (or "type": "Eliminate") with a "target": takes a character off the board
 *                instead of changing the backlog or tech debt:
 *                  { "selector": "Named", "name": "DevOps Guy" }  that character (title or "character")
 *                  { "selector": "Last" }                         the other side's latest character
 * Any other field (category, other actions, milestones, storyPoints, target, …) is kept on the
 * card for later rules but has no effect yet.
 *
 * A card whose title still starts with "TODO" is left out of the decks.
 */
export interface CardJson {
  title: string
  description: string
  backlog?: number
  techDebt?: number
  days?: number
  burnout?: number
  [field: string]: unknown
}

const FILES = import.meta.glob<CardJson>('../content/cards/*/*.json', { eager: true, import: 'default' })

const FOLDERS: Record<string, Side> = { player: 'dev', manager: 'mgr' }

function toCard(path: string, json: CardJson): CardDef | null {
  const match = path.match(/content\/cards\/([^/]+)\/([^/]+)\.json$/)
  const side = match && FOLDERS[match[1]]
  if (!match || !side) throw new Error(`${path}: card files go in src/content/cards/player or src/content/cards/manager`)
  const [, folder, name] = match
  const id = `${folder}/${name}`

  if (typeof json.title !== 'string' || typeof json.description !== 'string') {
    throw new Error(`src/content/cards/${id}.json needs a "title" and a "description"`)
  }
  if (json.title.trim().toUpperCase().startsWith('TODO')) return null

  const number = (field: 'backlog' | 'techDebt' | 'days' | 'burnout') => {
    const value = json[field]
    if (value === undefined) return 0
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error(`src/content/cards/${id}.json: "${field}" should be a number`)
    }
    return value
  }

  const eliminates = eliminateTarget(json)

  return {
    id,
    side,
    title: json.title,
    text: json.description,
    image: `/cards/${folder}/${name}.webp`,
    // An elimination card does only that: its backlog and tech debt numbers are ignored.
    impact: eliminates
      ? { backlog: 0, debt: 0, days: 0, burnout: 0 }
      : { backlog: number('backlog'), debt: number('techDebt'), days: number('days'), burnout: number('burnout') },
    character: json.action === 'Character',
    eliminates,
    data: json,
  }
}

/** The character an elimination card targets, or null if it isn't one (or has no target the rules know yet). */
function eliminateTarget(json: CardJson): CardDef['eliminates'] {
  const isEliminate = [json.action, json.type].some((v) => typeof v === 'string' && v.toLowerCase() === 'eliminate')
  const target = json.target
  if (!isEliminate || !target || typeof target !== 'object') return null
  const t = target as Record<string, unknown>
  if (t.selector === 'Last') return { kind: 'latest' }
  if (typeof t.name === 'string' && t.name.trim()) return { kind: 'named', name: t.name.trim() }
  return null
}

export const CARDS: Record<string, CardDef> = {}
export const DECKS: Record<Side, string[]> = { dev: [], mgr: [] }

for (const [path, json] of Object.entries(FILES).sort(([a], [b]) => a.localeCompare(b))) {
  const card = toCard(path, json)
  if (!card) continue
  CARDS[card.id] = card
  DECKS[card.side].push(card.id) // one copy of each card
}

/** Card backs: shown for draw piles, the manager's hand, and art that hasn't been made yet. */
export const CARD_BACKS: Record<Side, string> = {
  dev: '/cards/pc-player-back-image.webp',
  mgr: '/cards/mc-manager-back-image.webp',
}

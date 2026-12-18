import type { CardDef, Side } from './types'

/** The text on a card's face, from src/content/cards/{player,manager}/<image-name>.json. */
interface CardContent {
  title: string
  description: string
}

const CONTENT = import.meta.glob<CardContent>('../content/cards/*/*.json', { eager: true, import: 'default' })

/**
 * Art and face text for the card whose image is public/cards/<path>.webp.
 * The title shows above the art; the description shows below it as the card's rules text.
 */
function face(path: string): Pick<CardDef, 'title' | 'text' | 'image'> {
  const content = CONTENT[`../content/cards/${path}.json`]
  if (!content) throw new Error(`No card text for ${path}: add src/content/cards/${path}.json`)
  return { title: content.title, text: content.description, image: `/cards/${path}.webp` }
}

export const CARD_BACKS: Record<Side, string> = {
  dev: '/cards/pc-player-back-image.webp',
  mgr: '/cards/mc-manager-back-image.webp',
}

const DEV_CARDS: CardDef[] = [
  {
    id: 'force', side: 'dev', power: 8, copies: 1,
    flavor: 'History is written by whoever pushed last.', ...face('player/pc-coding-all-nighter'),
    abilities: [{ kind: 'selfDamageOnPlay', amount: 2 }],
  },
  {
    id: 'wom', side: 'dev', power: 3, copies: 2,
    flavor: 'Closed: cannot reproduce.', ...face('player/pc-wellness-radical-acceptance'),
    abilities: [{ kind: 'shieldOnLoss' }],
  },
  {
    id: 'duck', side: 'dev', power: 4, copies: 2,
    flavor: 'The duck never schedules a follow-up.', ...face('player/pc-wellness-rubber-duck'),
    abilities: [{ kind: 'healOnWin', amount: 3 }],
  },
  {
    id: 'est', side: 'dev', power: 5, copies: 2,
    flavor: 'Two weeks. Probably. Ish.', ...face('player/pc-reversal-too-busy'),
    abilities: [{ kind: 'winsTies' }],
  },
  {
    id: 'so', side: 'dev', power: 2, copies: 2,
    flavor: 'Marked as duplicate. Still works.', ...face('player/pc-recurring-agentic-coding'),
    abilities: [{ kind: 'bonusIfSecond', amount: 3 }],
  },
  {
    id: 'refactor', side: 'dev', power: 6, copies: 2,
    flavor: 'Nobody asked. Everybody pays.', ...face('player/pc-coding-legendary-refactor-1'),
    abilities: [],
  },
  {
    id: 'phones', side: 'dev', power: 4, copies: 2,
    flavor: 'The universal sign for “not now.”', ...face('player/pc-meeting-double-booked'),
    abilities: [{ kind: 'bonusIfSecond', amount: 3 }],
  },
  {
    id: 'feature', side: 'dev', power: 5, copies: 1,
    flavor: 'Documented in a README nobody reads.', ...face('player/pc-coding-not-in-roadmap'),
    abilities: [{ kind: 'shieldOnLoss' }],
  },
  {
    id: 'tests', side: 'dev', power: 3, copies: 1,
    flavor: 'Green checkmarks are a love language.', ...face('player/pc-mgmt-char-qa-lead'),
    abilities: [{ kind: 'lingering', effect: { name: 'Test coverage', rounds: 3, powerBonus: 1, description: '+1 power to your cards' } }],
  },
]

const MGR_CARDS: CardDef[] = [
  {
    id: 'qq', side: 'mgr', power: 3, copies: 2,
    flavor: 'It is never quick. It is rarely a question.', ...face('manager/mc-meeting-standup'),
    abilities: [{ kind: 'bonusIfSecond', amount: 3 }],
  },
  {
    id: 'circle', side: 'mgr', power: 4, copies: 2,
    flavor: 'Same meeting, next week, forever.', ...face('manager/mc-meeting-mandatory'),
    abilities: [{ kind: 'shieldOnLoss' }],
  },
  {
    id: 'deadline', side: 'mgr', power: 7, copies: 1,
    flavor: 'Leadership is aligned. You were not consulted.', ...face('manager/mc-mgmt-accelerated-release'),
    abilities: [],
  },
  {
    id: 'reply', side: 'mgr', power: 5, copies: 2,
    flavor: '+340 recipients.', ...face('manager/mc-coding-eliminate-recurring'),
    abilities: [{ kind: 'winsTies' }],
  },
  {
    id: 'fun', side: 'mgr', power: 4, copies: 2,
    flavor: 'Attendance will be noted.', ...face('manager/mc-mgmt-eliminate-intern'),
    abilities: [{ kind: 'healOnWin', amount: 3 }],
  },
  {
    id: 'reorg', side: 'mgr', power: 8, copies: 1,
    flavor: 'Your new manager is also Gary.', ...face('manager/mc-mgmt-reorganization'),
    abilities: [{ kind: 'selfDamageOnPlay', amount: 2 }],
  },
  {
    id: 'pmle', side: 'mgr', power: 6, copies: 2,
    flavor: 'Passive. Aggressive. Effective.', ...face('manager/mc-mgmt-aws-spend-1'),
    abilities: [{ kind: 'bonusIfSecond', amount: 3 }],
  },
  {
    id: 'synergy', side: 'mgr', power: 5, copies: 2,
    flavor: 'Nobody knows what it means. Nobody asks.', ...face('manager/mc-mgmt-char-consultants-1'),
    abilities: [],
  },
  {
    id: 'status', side: 'mgr', power: 2, copies: 1,
    flavor: 'This could have been an email.', ...face('manager/mc-coding-nephew-ci-cd'),
    abilities: [{ kind: 'lingering', effect: { name: 'Status meetings', rounds: 3, drainOpponent: 1, description: '−1 sanity each round' } }],
  },
]

// A title can use soft hyphens (\u00AD in JSON) so long words break cleanly on narrow hand cards.
export const CARDS: Record<string, CardDef> = Object.fromEntries(
  [...DEV_CARDS, ...MGR_CARDS].map((c) => [c.id, c]),
)

export const DECKS: Record<Side, CardDef[]> = { dev: DEV_CARDS, mgr: MGR_CARDS }

export const NAMES: Record<Side, string> = { dev: 'You', mgr: 'Gary' }
export const HP_LABEL: Record<Side, string> = { dev: 'sanity', mgr: 'patience' }

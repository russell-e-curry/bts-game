import type { CardDef, Side } from './types'

/** Card art lives in public/cards/{player,manager}/<name>.webp. */
const card = (path: string) => `/cards/${path}.webp`

export const CARD_BACKS: Record<Side, string> = {
  dev: '/cards/pc-player-back-image.webp',
  mgr: '/cards/mc-manager-back-image.webp',
}

const DEV_CARDS: CardDef[] = [
  {
    id: 'force', side: 'dev', title: 'git push --force', power: 8, copies: 1,
    text: 'You lose 2 sanity when you play this.',
    flavor: 'History is written by whoever pushed last.', image: card('player/pc-coding-all-nighter'),
    abilities: [{ kind: 'selfDamageOnPlay', amount: 2 }],
  },
  {
    id: 'wom', side: 'dev', title: 'Works on My Ma\u00ADchine', power: 3, copies: 2,
    text: 'If this loses, you take no damage.',
    flavor: 'Closed: cannot reproduce.', image: card('player/pc-wellness-radical-acceptance'),
    abilities: [{ kind: 'shieldOnLoss' }],
  },
  {
    id: 'duck', side: 'dev', title: 'Rubber Duck', power: 4, copies: 2,
    text: 'If this wins, restore 3 sanity.',
    flavor: 'The duck never schedules a follow-up.', image: card('player/pc-wellness-rubber-duck'),
    abilities: [{ kind: 'healOnWin', amount: 3 }],
  },
  {
    id: 'est', side: 'dev', title: 'Padded Esti\u00ADmate', power: 5, copies: 2,
    text: 'Wins ties.',
    flavor: 'Two weeks. Probably. Ish.', image: card('player/pc-reversal-too-busy'),
    abilities: [{ kind: 'winsTies' }],
  },
  {
    id: 'so', side: 'dev', title: 'Stack Over\u00ADflow Paste', power: 2, copies: 2,
    text: '+3 power if played second.',
    flavor: 'Marked as duplicate. Still works.', image: card('player/pc-recurring-agentic-coding'),
    abilities: [{ kind: 'bonusIfSecond', amount: 3 }],
  },
  {
    id: 'refactor', side: 'dev', title: 'Sur\u00ADprise Re\u00ADfactor', power: 6, copies: 2,
    text: 'No quirk. Just vibes.',
    flavor: 'Nobody asked. Everybody pays.', image: card('player/pc-coding-legendary-refactor-1'),
    abilities: [],
  },
  {
    id: 'phones', side: 'dev', title: 'Head\u00ADphones On', power: 4, copies: 2,
    text: '+3 power if played second.',
    flavor: 'The universal sign for “not now.”', image: card('player/pc-meeting-double-booked'),
    abilities: [{ kind: 'bonusIfSecond', amount: 3 }],
  },
  {
    id: 'feature', side: 'dev', title: 'It’s a Feature', power: 5, copies: 1,
    text: 'If this loses, you take no damage.',
    flavor: 'Documented in a README nobody reads.', image: card('player/pc-coding-not-in-roadmap'),
    abilities: [{ kind: 'shieldOnLoss' }],
  },
  {
    id: 'tests', side: 'dev', title: 'Auto\u00ADmated Tests', power: 3, copies: 1,
    text: 'Lasts 3 rounds: your cards get +1 power.',
    flavor: 'Green checkmarks are a love language.', image: card('player/pc-mgmt-char-qa-lead'),
    abilities: [{ kind: 'lingering', effect: { name: 'Test coverage', rounds: 3, powerBonus: 1, description: '+1 power to your cards' } }],
  },
]

const MGR_CARDS: CardDef[] = [
  {
    id: 'qq', side: 'mgr', title: 'Quick Question?', power: 3, copies: 2,
    text: '+3 power if Gary plays it second.',
    flavor: 'It is never quick. It is rarely a question.', image: card('manager/mc-meeting-standup'),
    abilities: [{ kind: 'bonusIfSecond', amount: 3 }],
  },
  {
    id: 'circle', side: 'mgr', title: 'Let’s Circle Back', power: 4, copies: 2,
    text: 'If this loses, Gary takes no damage.',
    flavor: 'Same meeting, next week, forever.', image: card('manager/mc-meeting-mandatory'),
    abilities: [{ kind: 'shieldOnLoss' }],
  },
  {
    id: 'deadline', side: 'mgr', title: 'Moves the Dead\u00ADline', power: 7, copies: 1,
    text: 'No quirk. Just pain.',
    flavor: 'Leadership is aligned. You were not consulted.', image: card('manager/mc-mgmt-accelerated-release'),
    abilities: [],
  },
  {
    id: 'reply', side: 'mgr', title: 'Reply-All', power: 5, copies: 2,
    text: 'Wins ties.',
    flavor: '+340 recipients.', image: card('manager/mc-coding-eliminate-recurring'),
    abilities: [{ kind: 'winsTies' }],
  },
  {
    id: 'fun', side: 'mgr', title: 'Manda\u00ADtory Fun', power: 4, copies: 2,
    text: 'If this wins, Gary restores 3 patience.',
    flavor: 'Attendance will be noted.', image: card('manager/mc-mgmt-eliminate-intern'),
    abilities: [{ kind: 'healOnWin', amount: 3 }],
  },
  {
    id: 'reorg', side: 'mgr', title: 'Sur\u00ADprise Reorg', power: 8, copies: 1,
    text: 'Gary loses 2 patience when he plays this.',
    flavor: 'Your new manager is also Gary.', image: card('manager/mc-mgmt-reorganization'),
    abilities: [{ kind: 'selfDamageOnPlay', amount: 2 }],
  },
  {
    id: 'pmle', side: 'mgr', title: 'Per My Last Email', power: 6, copies: 2,
    text: '+3 power if Gary plays it second.',
    flavor: 'Passive. Aggressive. Effective.', image: card('manager/mc-mgmt-aws-spend-1'),
    abilities: [{ kind: 'bonusIfSecond', amount: 3 }],
  },
  {
    id: 'synergy', side: 'mgr', title: 'Synergy', power: 5, copies: 2,
    text: 'No quirk.',
    flavor: 'Nobody knows what it means. Nobody asks.', image: card('manager/mc-mgmt-char-consultants-1'),
    abilities: [],
  },
  {
    id: 'status', side: 'mgr', title: 'Weekly Status Meet\u00ADing', power: 2, copies: 1,
    text: 'Lasts 3 rounds: you lose 1 sanity at the end of each round.',
    flavor: 'This could have been an email.', image: card('manager/mc-coding-nephew-ci-cd'),
    abilities: [{ kind: 'lingering', effect: { name: 'Status meetings', rounds: 3, drainOpponent: 1, description: '−1 sanity each round' } }],
  },
]

// Titles carry soft hyphens (\u00AD) so long words break cleanly on narrow hand cards.
export const CARDS: Record<string, CardDef> = Object.fromEntries(
  [...DEV_CARDS, ...MGR_CARDS].map((c) => [c.id, c]),
)

export const DECKS: Record<Side, CardDef[]> = { dev: DEV_CARDS, mgr: MGR_CARDS }

export const NAMES: Record<Side, string> = { dev: 'You', mgr: 'Gary' }
export const HP_LABEL: Record<Side, string> = { dev: 'sanity', mgr: 'patience' }

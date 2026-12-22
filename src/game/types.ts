export type Side = 'dev' | 'mgr'

/**
 * A change to the sprint. Signed: backlog −8 burns 8 points, debt +10 adds 10% tech debt,
 * days −1 takes a day off the sprint.
 */
export interface Impact {
  backlog?: number
  debt?: number
  days?: number
  /** Your burnout, in percentage points. */
  burnout?: number
}

/** The shared sprint both players fight over. */
export interface Sprint {
  /** Story points left. You win when this reaches 0. */
  backlog: number
  /** Tech debt, 0–100%. Production goes down at 100%. */
  debt: number
  /** Days left in the sprint. Each round is a day; at 0 the deadline is missed. */
  daysLeft: number
  /** Your burnout, 0–100%. Discarding adds to it, and so do some cards. At 100% you're burned out. */
  burnout: number
}

export interface CardDef {
  /** "<folder>/<file name>", e.g. "player/pc-coding-adderall". */
  id: string
  side: Side
  title: string
  /** The card's description, shown below the art. */
  text: string
  /** What the card does to the sprint when played. */
  impact: Required<Impact>
  /** URL of the card art (public/cards/...). If the file is missing, the card back is shown instead. */
  image: string
  /**
   * A character (JSON "action": "Character"): once played it stays on the board, and its backlog and
   * tech debt changes repeat at the end of every later day while it's there.
   */
  character: boolean
  /**
   * An elimination card (JSON "action" or "type": "Eliminate"): instead of changing the backlog or
   * tech debt, it takes a character off the board for good. Either a character named in its "target"
   * (matched against character titles, or their "character" field), or the other side's latest
   * character ("selector": "Last").
   */
  eliminates: { kind: 'named'; name: string } | { kind: 'latest' } | null
  /** Everything in the card's JSON file, including fields the rules don't use yet. */
  data: Record<string, unknown>
}

export interface CardInstance {
  uid: number
  defId: string
}

export interface ActiveEffect {
  uid: number
  owner: Side
  /** uid of the card instance that created it. */
  sourceUid: number
  name: string
  description: string
  /** Rounds left, or null for an effect that lasts until something removes it (a character on the board). */
  roundsLeft: number | null
  /** Applied to the sprint at the end of each round while active. */
  perRound: Impact
}

export interface PlayerState {
  hand: CardInstance[]
  drawPile: CardInstance[]
  discard: CardInstance[]
}

export type Phase = 'lead' | 'respond' | 'result' | 'over'

export interface RoundRecord {
  round: number
  leader: Side
  dev: CardInstance
  mgr: CardInstance
  /** Net change to the sprint this round, lingering effects included. */
  delta: Required<Impact>
  /** Uids of the character cards eliminated this round. */
  eliminated: number[]
  summary: string
}

export interface GameState {
  seed: number
  nextUid: number
  round: number
  leader: Side
  phase: Phase
  players: Record<Side, PlayerState>
  sprint: Sprint
  table: Record<Side, CardInstance | null>
  effects: ActiveEffect[]
  /** How many cards you've discarded this game (each one cost burnout). */
  discards: number
  /** Uids of character cards that have been eliminated: out of the game for good. */
  eliminated: number[]
  /** Newest first. */
  history: RoundRecord[]
  lastRound: RoundRecord | null
  winner: Side | null
  /** Why the game ended: you shipped, production went down, or the deadline passed. */
  ending: 'shipped' | 'outage' | 'burnout' | 'deadline' | null
}

export type Action =
  | { type: 'play'; side: Side; uid: number }
  /** Trash a card from your hand and draw a new one: on your turn, as often as you like, for +10% burnout each. */
  | { type: 'discard'; side: Side; uid: number }
  | { type: 'managerMove' }
  | { type: 'nextRound' }
  | { type: 'restart'; seed: number }

export type Side = 'home' | 'away'

export type CrowdReaction = 'roar' | 'groan' | 'gasp' | 'boo' | 'whistle' | 'silence' | 'ole'

export type EventType =
  | 'kickoff'
  | 'goal'
  | 'shot_saved'
  | 'near_miss'
  | 'offside'
  | 'foul'
  | 'yellow_card'
  | 'red_card'
  | 'penalty_won'
  | 'penalty_scored'
  | 'penalty_missed'
  | 'free_kick'
  | 'corner'
  | 'big_save'
  | 'substitution'
  | 'var_review'
  | 'goal_disallowed'
  | 'halftime'
  | 'fulltime'
  | 'injury'

export interface MatchEvent {
  id: string
  /** Match clock label, e.g. "23'" or "45+2'" */
  minute: string
  /** Ordering key in seconds of compressed replay time */
  t: number
  type: EventType
  side: Side | null
  player?: string
  /** Plain factual description of what literally happened on the pitch */
  detail: string
  /** Where on the pitch it happened, 0-100 each (0,0 = home's left corner) */
  x: number
  y: number
  /** How the stadium reacted */
  crowd: CrowdReaction
  /** 1 (routine) .. 5 (decisive moment) */
  importance: number
  /** Running score after this event */
  score: [number, number]
  /** Real player positions at this moment (StatsBomb freeze-frame), 0-100 each */
  freeze?: { x: number; y: number; mate: boolean }[]
}

export interface Team {
  name: string
  short: string
  abbr: string
  color: string
  textColor: string
}

export interface PositionSnapshot {
  /** match seconds */
  t: number
  players: { x: number; y: number; mate: boolean }[]
}

export interface Match {
  id: string
  competition: string
  stage: string
  venue: string
  home: Team
  away: Team
  events: MatchEvent[]
  /** dense all-player position track (StatsBomb 360) for live movement */
  positions?: PositionSnapshot[]
}

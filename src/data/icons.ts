import type { EventType } from './types'
import type { IconName } from '../components/Icon'

export const EVENT_ICON: Record<EventType, IconName> = {
  kickoff: 'soccer',
  goal: 'goal',
  shot_saved: 'save',
  near_miss: 'miss',
  offside: 'offside',
  foul: 'foul',
  yellow_card: 'card',
  red_card: 'card',
  penalty_won: 'whistle',
  penalty_scored: 'goal',
  penalty_missed: 'miss',
  free_kick: 'whistle',
  corner: 'flag',
  big_save: 'save',
  substitution: 'sub',
  var_review: 'review',
  goal_disallowed: 'close',
  halftime: 'clock',
  fulltime: 'trophy',
  injury: 'info',
}

export const EVENT_LABEL: Record<EventType, string> = {
  kickoff: 'Kickoff',
  goal: 'Goal',
  shot_saved: 'Shot saved',
  near_miss: 'Near miss',
  offside: 'Offside',
  foul: 'Foul',
  yellow_card: 'Yellow card',
  red_card: 'Red card',
  penalty_won: 'Penalty won',
  penalty_scored: 'Penalty scored',
  penalty_missed: 'Penalty missed',
  free_kick: 'Free kick',
  corner: 'Corner',
  big_save: 'Big save',
  substitution: 'Substitution',
  var_review: 'VAR review',
  goal_disallowed: 'Goal disallowed',
  halftime: 'Half time',
  fulltime: 'Full time',
  injury: 'Injury',
}

/** Accent color per crowd reaction, reused across the bright UI. */
export const REACTION_COLOR: Record<string, string> = {
  roar: '#00c389',
  groan: '#ff8a00',
  gasp: '#0b5fff',
  boo: '#ff2d78',
  whistle: '#ffc400',
  ole: '#7c3aed',
  silence: '#94a3b8',
}

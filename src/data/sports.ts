import type { EventType } from './types'
import type { IconName } from '../components/Icon'

export type SportId = 'basketball' | 'football' | 'cricket'

export interface Analogy {
  /** Short punchy label, e.g. "Flagrant foul" */
  headline: string
  /** One-line explanation in the target sport's language */
  blurb: string
}

export interface Sport {
  id: SportId
  name: string
  icon: IconName
  /** Short noun for the playing surface */
  surface: string
  accent: string
  /** CSS class used to render the surface */
  fieldClass: string
  /** Deterministic soccer-event to this-sport analogy. Doubles as LLM grounding. */
  analogies: Record<EventType, Analogy>
}

export const SPORTS: Record<SportId, Sport> = {
  basketball: {
    id: 'basketball',
    name: 'Basketball',
    icon: 'basketball',
    surface: 'court',
    accent: '#f59e0b',
    fieldClass: 'court-wood',
    analogies: {
      kickoff: { headline: 'Tip-off', blurb: 'The opening tip. The game is live.' },
      goal: { headline: 'Bucket', blurb: 'A made basket that puts points up and swings the momentum.' },
      shot_saved: { headline: 'Blocked at the rim', blurb: 'A sure score swatted away by the last line of defense.' },
      near_miss: { headline: 'In-and-out rim job', blurb: 'A shot that rattles the rim and pops out, agonizingly close.' },
      offside: { headline: 'Offensive three seconds', blurb: 'The bucket counts for nothing because they broke a positioning rule before scoring.' },
      foul: { headline: 'Personal foul', blurb: 'Illegal contact, so possession goes the other way.' },
      yellow_card: { headline: 'Technical foul', blurb: 'An official warning on the record. One more and you are gone.' },
      red_card: { headline: 'Ejection', blurb: 'Tossed from the game. The team plays a man down the rest of the way.' },
      penalty_won: { headline: 'Trip to the line', blurb: 'Fouled in the act of shooting, so an open set shot is awarded.' },
      penalty_scored: { headline: 'Two-point shot good', blurb: 'Calmly knocks down the open look. Points on the board.' },
      penalty_missed: { headline: 'Two-point miss', blurb: 'Misses the open look, a gift left on the table.' },
      free_kick: { headline: 'Set play inbound', blurb: 'A designed dead-ball play from the sideline.' },
      corner: { headline: 'Baseline inbound set', blurb: 'A scripted inbound under the basket, danger from a dead ball.' },
      big_save: { headline: 'Chase-down block', blurb: 'A spectacular last-second rejection that saves the game.' },
      substitution: { headline: 'Substitution', blurb: 'Fresh legs check in off the bench.' },
      var_review: { headline: 'Replay review', blurb: 'Officials head to the monitor to check the call.' },
      goal_disallowed: { headline: 'Basket waved off', blurb: 'The score is wiped out after a replay review.' },
      halftime: { headline: 'Halftime', blurb: 'Into the locker room to reset and adjust.' },
      fulltime: { headline: 'Final buzzer', blurb: 'Game over. The result is locked in.' },
      injury: { headline: 'Injury timeout', blurb: 'Play stops while a player is treated.' },
    },
  },
  football: {
    id: 'football',
    name: 'American Football',
    icon: 'football',
    surface: 'field',
    accent: '#16a34a',
    fieldClass: 'field-stripes',
    analogies: {
      kickoff: { headline: 'Kickoff', blurb: 'The ball is in the air. Game on.' },
      goal: { headline: 'Touchdown', blurb: 'Six points. They marched it in and the crowd loses it.' },
      shot_saved: { headline: 'Goal-line stand', blurb: 'A certain score stuffed at the one-yard line by the defense.' },
      near_miss: { headline: 'Incomplete in the end zone', blurb: 'A touchdown that slips through the receiver hands, inches short.' },
      offside: { headline: 'Touchdown called back', blurb: 'The score comes off the board because someone broke formation before the play counted.' },
      foul: { headline: 'Personal foul', blurb: 'A penalty flag, and the other team gets yardage.' },
      yellow_card: { headline: 'Personal foul and warning', blurb: 'A flag plus a stern word. Push it again and you are done.' },
      red_card: { headline: 'Ejection', blurb: 'Thrown out of the game. The team is shorthanded the rest of the way.' },
      penalty_won: { headline: 'Field goal unit on', blurb: 'A stoppage sends on the kicker for a near-certain three points.' },
      penalty_scored: { headline: 'Field goal good', blurb: 'Splits the uprights from short range. Points on the board.' },
      penalty_missed: { headline: 'Field goal missed', blurb: 'Pushes the short kick wide, a brutal letdown.' },
      free_kick: { headline: 'Free play', blurb: 'A dead-ball set piece with a designed shot at the defense.' },
      corner: { headline: 'Red-zone set play', blurb: 'A scripted play inside scoring range. High danger.' },
      big_save: { headline: 'End-zone interception', blurb: 'A game-saving pick that steals a sure touchdown.' },
      substitution: { headline: 'Personnel change', blurb: 'A fresh package of players trots on.' },
      var_review: { headline: 'Booth review', blurb: 'The play is under instant-replay review.' },
      goal_disallowed: { headline: 'Touchdown overturned', blurb: 'Replay wipes the score off the board.' },
      halftime: { headline: 'Halftime', blurb: 'Adjustments in the locker room.' },
      fulltime: { headline: 'Final whistle', blurb: 'Clock hits zero. Result is final.' },
      injury: { headline: 'Injury timeout', blurb: 'Play halts while a player is attended to.' },
    },
  },
  cricket: {
    id: 'cricket',
    name: 'Cricket',
    icon: 'cricket',
    surface: 'ground',
    accent: '#0ea5e9',
    fieldClass: 'pitch-cricket',
    analogies: {
      kickoff: { headline: 'First ball', blurb: 'The opening delivery of the innings.' },
      goal: { headline: 'Six', blurb: 'Smashed over the rope for the maximum, and the crowd goes up.' },
      shot_saved: { headline: 'Boundary saved', blurb: 'A diving fielder turns a certain six into nothing.' },
      near_miss: { headline: 'Edged past the keeper', blurb: 'A thick edge flies a whisker wide of the stumps. Heart in mouth.' },
      offside: { headline: 'Wicket off a no-ball', blurb: 'The dismissal does not count because an illegal delivery means the batter stays.' },
      foul: { headline: 'Wide or illegal ball', blurb: 'A bad delivery, so a run is handed over and the ball is bowled again.' },
      yellow_card: { headline: 'Official warning', blurb: 'The umpire formally warns the bowler. Next time there are consequences.' },
      red_card: { headline: 'Bowler sent off', blurb: 'Removed from the attack, so the side is a frontline bowler short.' },
      penalty_won: { headline: 'No-ball called', blurb: 'An illegal delivery, so a free hit is awarded.' },
      penalty_scored: { headline: 'Free hit, six', blurb: 'A cannot-get-out ball put away over the rope.' },
      penalty_missed: { headline: 'Free hit wasted', blurb: 'A cannot-get-out ball squandered, runs left out there.' },
      free_kick: { headline: 'Free hit', blurb: 'A delivery where the batter cannot be dismissed. Pure upside.' },
      corner: { headline: 'Pressure over', blurb: 'A tight, attacking set of deliveries with wickets in the air.' },
      big_save: { headline: 'Screamer at the boundary', blurb: 'A flying catch that saves the game on the rope.' },
      substitution: { headline: 'Bowling change', blurb: 'A fresh bowler is brought into the attack.' },
      var_review: { headline: 'DRS review', blurb: 'It goes upstairs to the third umpire for a verdict.' },
      goal_disallowed: { headline: 'Six ruled a catch', blurb: 'The third umpire overturns it and the runs come off.' },
      halftime: { headline: 'Innings break', blurb: 'One side turn ends and the chase is set up.' },
      fulltime: { headline: 'Match decided', blurb: 'Last ball bowled. The result is in.' },
      injury: { headline: 'Physio on', blurb: 'Play pauses while a player is treated.' },
    },
  },
}

export const SPORT_LIST = Object.values(SPORTS)

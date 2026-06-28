import type { Match } from './types'

// A dramatic (fictional) FIFA World Cup 2026 Round of 16 tie, built to "replay"
// like a live feed. USA = home, Brazil = away. Picked because it maximizes the
// casual-US-viewer hook the whole product is about.
export const MATCH: Match = {
  id: 'wc2026-r16-usa-bra',
  competition: 'FIFA World Cup 26',
  stage: 'Round of 16',
  venue: 'MetLife Stadium, New Jersey',
  home: {
    name: 'United States',
    short: 'USA',
    abbr: 'USA',
    color: '#1b3a8c',
    textColor: '#ffffff',
  },
  away: {
    name: 'Brazil',
    short: 'Brazil',
    abbr: 'BRA',
    color: '#f7d016',
    textColor: '#0a5c2e',
  },
  events: [
    { id: 'e01', minute: "1'", t: 60, type: 'kickoff', side: 'home', detail: 'Kickoff. United States get the match underway.', x: 50, y: 50, crowd: 'roar', importance: 2, score: [0, 0] },
    { id: 'e02', minute: "8'", t: 480, type: 'near_miss', side: 'away', player: 'Vinícius Jr.', detail: 'Vinícius cuts in and curls a shot inches past the far post.', x: 22, y: 38, crowd: 'gasp', importance: 3, score: [0, 0] },
    { id: 'e03', minute: "14'", t: 840, type: 'foul', side: 'home', player: 'Tyler Adams', detail: 'Adams catches Rodrygo late in midfield. Free kick to Brazil.', x: 40, y: 60, crowd: 'whistle', importance: 2, score: [0, 0] },
    { id: 'e04', minute: "19'", t: 1140, type: 'yellow_card', side: 'home', player: 'Tyler Adams', detail: 'Adams is booked for a second cynical foul to stop a counter.', x: 38, y: 55, crowd: 'whistle', importance: 3, score: [0, 0] },
    { id: 'e05', minute: "23'", t: 1380, type: 'corner', side: 'away', player: 'Brazil', detail: 'Brazil win a corner on the right after a deflected cross.', x: 100, y: 100, crowd: 'silence', importance: 2, score: [0, 0] },
    { id: 'e06', minute: "27'", t: 1620, type: 'goal', side: 'home', player: 'Christian Pulisic', detail: 'Pulisic latches onto a through ball and slots it past Alisson. USA lead.', x: 88, y: 46, crowd: 'roar', importance: 5, score: [1, 0] },
    { id: 'e07', minute: "34'", t: 2040, type: 'offside', side: 'away', player: 'Endrick', detail: 'Endrick puts the ball in the net but the flag is up. He was a yard offside.', x: 92, y: 52, crowd: 'groan', importance: 4, score: [1, 0] },
    { id: 'e08', minute: "41'", t: 2460, type: 'big_save', side: 'home', player: 'Matt Turner', detail: 'Turner flies to his left to tip a Raphinha rocket around the post.', x: 10, y: 44, crowd: 'gasp', importance: 4, score: [1, 0] },
    { id: 'e09', minute: "45+2'", t: 2820, type: 'halftime', side: null, detail: 'Halftime. United States lead Brazil 1-0 against the run of play.', x: 50, y: 50, crowd: 'silence', importance: 2, score: [1, 0] },
    { id: 'e10', minute: "50'", t: 3000, type: 'goal', side: 'away', player: 'Rodrygo', detail: 'Rodrygo finishes a slick three-pass move to level it. Brazil are back.', x: 12, y: 50, crowd: 'roar', importance: 5, score: [1, 1] },
    { id: 'e11', minute: "58'", t: 3480, type: 'penalty_won', side: 'home', player: 'Weston McKennie', detail: 'McKennie is clipped by Marquinhos inside the box. The referee points to the spot.', x: 86, y: 50, crowd: 'gasp', importance: 4, score: [1, 1] },
    { id: 'e12', minute: "59'", t: 3540, type: 'penalty_scored', side: 'home', player: 'Christian Pulisic', detail: 'Pulisic sends Alisson the wrong way from the spot. USA lead again.', x: 92, y: 50, crowd: 'roar', importance: 5, score: [2, 1] },
    { id: 'e13', minute: "66'", t: 3960, type: 'red_card', side: 'away', player: 'Casemiro', detail: 'Casemiro is shown a second yellow for a wild lunge. Brazil down to ten men.', x: 45, y: 48, crowd: 'gasp', importance: 5, score: [2, 1] },
    { id: 'e14', minute: "72'", t: 4320, type: 'near_miss', side: 'home', player: 'Tim Weah', detail: 'Weah breaks free on the counter but drags his shot just wide.', x: 84, y: 40, crowd: 'groan', importance: 3, score: [2, 1] },
    { id: 'e15', minute: "78'", t: 4680, type: 'goal', side: 'away', player: 'Endrick', detail: 'Ten-man Brazil hit back. Endrick heads in a Raphinha free kick to make it 2-2.', x: 10, y: 48, crowd: 'roar', importance: 5, score: [2, 2] },
    { id: 'e16', minute: "84'", t: 5040, type: 'var_review', side: 'away', player: 'VAR', detail: 'VAR is checking a possible handball in the buildup to a Brazil goal.', x: 14, y: 50, crowd: 'silence', importance: 4, score: [2, 2] },
    { id: 'e17', minute: "85'", t: 5100, type: 'goal_disallowed', side: 'away', player: 'Raphinha', detail: 'The goal is chalked off for handball in the buildup. Still 2-2.', x: 14, y: 50, crowd: 'groan', importance: 4, score: [2, 2] },
    { id: 'e18', minute: "89'", t: 5340, type: 'big_save', side: 'home', player: 'Matt Turner', detail: 'Turner somehow keeps out Vinícius from point-blank range.', x: 8, y: 50, crowd: 'gasp', importance: 4, score: [2, 2] },
    { id: 'e19', minute: "90+4'", t: 5640, type: 'goal', side: 'home', player: 'Giovanni Reyna', detail: 'Reyna curls in a stoppage-time winner off the bench. The stadium erupts.', x: 90, y: 44, crowd: 'roar', importance: 5, score: [3, 2] },
    { id: 'e20', minute: "90+6'", t: 5760, type: 'fulltime', side: null, detail: 'Full time. United States stun Brazil 3-2 to reach the quarterfinals.', x: 50, y: 50, crowd: 'roar', importance: 5, score: [3, 2] },
  ],
}

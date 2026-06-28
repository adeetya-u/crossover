// Crossover, real World Cup match loader.
// Pulls REAL event data (with real on-pitch x/y coordinates and shot
// freeze-frames showing every player's position) from StatsBomb's free open
// data, and reshapes it into Crossover's timeline so it can "replay" like live.
// Default: the 2022 World Cup Final, Argentina 3-3 France (Messi vs Mbappé).
// StatsBomb open data is free and keyless; raw.githubusercontent serves CORS *.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
}

const SB = 'https://raw.githubusercontent.com/statsbomb/open-data/master/data'

// StatsBomb pitch is 120 x 80. Normalize to 0-100 each.
const nx = (x: number) => Math.max(0, Math.min(100, (x / 120) * 100))
const ny = (y: number) => Math.max(0, Math.min(100, (y / 80) * 100))

interface SBEvent {
  id: string
  period: number
  minute: number
  second: number
  type: { name: string }
  team?: { name: string }
  player?: { name: string }
  location?: [number, number]
  play_pattern?: { name: string }
  shot?: {
    outcome?: { name: string }
    type?: { name: string }
    freeze_frame?: { location: [number, number]; teammate: boolean; player?: { name: string } }[]
  }
  foul_committed?: { card?: { name: string } }
  bad_behaviour?: { card?: { name: string } }
  substitution?: { replacement?: { name: string } }
}

interface OutEvent {
  id: string
  minute: string
  t: number
  type: string
  side: 'home' | 'away' | null
  player?: string
  detail: string
  x: number
  y: number
  crowd: string
  importance: number
  score: [number, number]
  freeze?: { x: number; y: number; mate: boolean }[]
}

function fmtMinute(period: number, minute: number): string {
  if (period === 1 && minute > 45) return `45+${minute - 45}'`
  if (period === 2 && minute > 90) return `90+${minute - 90}'`
  if (period >= 3) return `${minute}'`
  return `${minute}'`
}

export default async function (req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders })

  let matchId = '3869685' // 2022 WC Final
  if (req.method === 'POST') {
    try {
      const b = await req.json()
      if (b?.matchId) matchId = String(b.matchId)
    } catch {
      /* default */
    }
  }

  try {
    const resp = await fetch(`${SB}/events/${matchId}.json`)
    if (!resp.ok) return json({ error: `StatsBomb ${resp.status}` }, 502)
    const events: SBEvent[] = await resp.json()

    // Identify the two teams from the Starting XI events (order = home, away).
    const teamOrder: string[] = []
    for (const e of events) {
      if (e.type.name === 'Starting XI' && e.team && !teamOrder.includes(e.team.name)) teamOrder.push(e.team.name)
      if (teamOrder.length === 2) break
    }
    const [homeName, awayName] = teamOrder
    const sideOf = (team?: string): 'home' | 'away' | null =>
      team === homeName ? 'home' : team === awayName ? 'away' : null

    const out: OutEvent[] = []
    let h = 0
    let a = 0
    let inShootout = false

    const push = (e: SBEvent, type: string, detail: string, crowd: string, importance: number) => {
      const loc = e.location ?? [60, 40]
      const freeze = e.shot?.freeze_frame?.map((f) => ({ x: nx(f.location[0]), y: ny(f.location[1]), mate: f.teammate }))
      out.push({
        id: e.id,
        minute: fmtMinute(e.period, e.minute),
        t: e.minute * 60 + e.second,
        type,
        side: sideOf(e.team?.name),
        player: e.player?.name,
        detail,
        x: nx(loc[0]),
        y: ny(loc[1]),
        crowd,
        importance,
        score: [h, a],
        freeze,
      })
    }

    for (const e of events) {
      const name = e.type.name
      const team = e.team?.name
      const side = sideOf(team)
      const who = e.player?.name?.split(' ').slice(-1)[0] ?? team ?? ''

      if (e.period >= 5) inShootout = true

      if (name === 'Half Start' && e.period === 1 && out.length === 0) {
        push(e, 'kickoff', `Kickoff at the Lusail Stadium. ${homeName} vs ${awayName} in the World Cup Final.`, 'roar', 2)
        continue
      }
      if (name === 'Shot') {
        const outcome = e.shot?.outcome?.name
        const isPen = e.shot?.type?.name === 'Penalty'
        if (outcome === 'Goal') {
          if (side === 'home') h++
          else if (side === 'away') a++
          if (inShootout) {
            push(e, 'penalty_scored', `${who} scores in the shootout. Nerves of steel.`, 'roar', 4)
          } else if (isPen) {
            push(e, 'penalty_scored', `${who} buries the penalty. The net ripples and the stadium shakes.`, 'roar', 5)
          } else {
            push(e, 'goal', `${who} scores for ${team}! A World Cup Final goal.`, 'roar', 5)
          }
        } else if (inShootout) {
          push(e, 'penalty_missed', `${who}'s shootout penalty is missed. Agony.`, 'groan', 4)
        } else if (outcome === 'Saved' || outcome === 'Saved to Post') {
          push(e, 'big_save', `Huge save to deny ${who}. The keeper keeps them level.`, 'gasp', 4)
        } else if (outcome === 'Blocked') {
          push(e, 'shot_saved', `${who}'s shot is blocked by a desperate defender.`, 'gasp', 3)
        } else if (outcome === 'Off T' || outcome === 'Wayward' || outcome === 'Post') {
          push(e, 'near_miss', `${who} goes close but it's just off target. Inches away.`, 'groan', 3)
        }
        continue
      }
      if (name === 'Offside') {
        push(e, 'offside', `${who} is flagged offside, the move is dead.`, 'groan', 3)
        continue
      }
      if (name === 'Foul Committed') {
        const card = e.foul_committed?.card?.name
        if (card === 'Yellow Card' || card === 'Second Yellow') {
          push(e, 'yellow_card', `${who} goes into the book for a cynical foul.`, 'whistle', 3)
        } else if (card === 'Red Card') {
          push(e, 'red_card', `${who} is sent off! Down to ten in the Final.`, 'gasp', 5)
        }
        // skip uncarded fouls to keep the timeline tight
        continue
      }
      if (name === 'Bad Behaviour') {
        const card = e.bad_behaviour?.card?.name
        if (card === 'Yellow Card') push(e, 'yellow_card', `${who} is booked.`, 'whistle', 2)
        else if (card === 'Red Card') push(e, 'red_card', `${who} sees red!`, 'gasp', 5)
        continue
      }
      if (name === 'Substitution') {
        const repl = e.substitution?.replacement?.name?.split(' ').slice(-1)[0] ?? ''
        push(e, 'substitution', `${team} change: ${repl} on for ${who}.`, 'silence', 2)
        continue
      }
      if (name === 'Half End') {
        if (e.period === 1) push(e, 'halftime', `Half time. ${homeName} ${h} - ${a} ${awayName}.`, 'silence', 2)
        else if (e.period === 2) push(e, 'halftime', `Full time in regulation, ${h}-${a}. We go to extra time.`, 'gasp', 3)
      }
    }

    // Final whistle as the last event.
    const last = out[out.length - 1]
    if (last) {
      out.push({
        id: 'fulltime',
        minute: last.minute,
        t: last.t + 30,
        type: 'fulltime',
        side: null,
        detail: `Full time. ${homeName} ${h} - ${a} ${awayName}${a !== h ? '' : ' (decided on penalties)'}.`,
        x: 50,
        y: 50,
        crowd: 'roar',
        importance: 5,
        score: [h, a],
      })
    }

    return json({
      id: `sb-${matchId}`,
      competition: 'FIFA World Cup 2022™',
      stage: 'Final',
      venue: 'Lusail Stadium, Qatar',
      source: 'StatsBomb open data',
      home: { name: homeName, short: homeName, abbr: homeName.slice(0, 3).toUpperCase(), color: '#75AADB', textColor: '#0b2545', emoji: '🇦🇷' },
      away: { name: awayName, short: awayName, abbr: awayName.slice(0, 3).toUpperCase(), color: '#1A2D6D', textColor: '#ffffff', emoji: '🇫🇷' },
      events: out,
    })
  } catch (e) {
    return json({ error: String(e) }, 500)
  }
}

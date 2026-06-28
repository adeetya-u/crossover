// Translate real soccer player positions (StatsBomb 360, 0..100 x/y, mate flag)
// into a believable arrangement for the viewer's sport: a line-of-scrimmage
// formation for American football, 5v5 half-court spacing for basketball, and a
// batsmen + bowler + fielding-ring layout for cricket. Designed via a multi-agent
// workflow; output coordinates match how SportField renders each surface.

import type { SportId } from '../data/sports'

export type Pt = { x: number; y: number; mate: boolean }
interface Ev {
  type: string
  x: number
  y: number
}

// ---- shared helpers ----------------------------------------------------------
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const round1 = (v: number) => Math.round(v * 10) / 10
const d2 = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return dx * dx + dy * dy
}
function nearestN(list: Pt[], ev: { x: number; y: number }, n: number): Pt[] {
  return list
    .map((p, i) => ({ p, i, d: d2(p, ev) }))
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .slice(0, n)
    .map((o) => o.p)
}
const rankByCentral = (list: Pt[]) => [...list].sort((a, b) => Math.abs(a.y - 50) - Math.abs(b.y - 50))
const rankByX = (list: Pt[], dir: 1 | -1 = 1) => [...list].sort((a, b) => (dir > 0 ? b.x - a.x : a.x - b.x))

function normalizePlayers(raw: Pt[] | undefined): Pt[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y))
    .map((p) => ({ x: clamp(p.x, 0, 100), y: clamp(p.y, 0, 100), mate: !!p.mate }))
}
function normalizeEvent(ev: Partial<Ev> | undefined): Ev {
  return {
    type: ev?.type ?? 'kickoff',
    x: Number.isFinite(ev?.x as number) ? clamp(ev!.x as number, 0, 100) : 50,
    y: Number.isFinite(ev?.y as number) ? clamp(ev!.y as number, 0, 100) : 50,
  }
}

export type Phase = 'score' | 'penalty' | 'restart' | 'dead' | 'live'
const DEAD = new Set(['foul', 'yellow_card', 'red_card', 'offside', 'substitution', 'var_review', 'goal_disallowed', 'halftime', 'fulltime', 'injury'])
export function classifyEvent(t: string): Phase {
  if (t === 'goal') return 'score'
  if (t === 'penalty_won' || t === 'penalty_scored' || t === 'penalty_missed') return 'penalty'
  if (t === 'kickoff') return 'restart'
  return DEAD.has(t) ? 'dead' : 'live'
}

const finalize = (out: Pt[], loX: number, hiX: number, loY: number, hiY: number): Pt[] =>
  out.map((p) => ({ x: round1(clamp(p.x, loX, hiX)), y: round1(clamp(p.y, loY, hiY)), mate: p.mate }))

// ---- American football: line of scrimmage ------------------------------------
function footballTransform(players: Pt[], ev: Ev, phase: Phase): Pt[] {
  const off = players.filter((p) => p.mate).slice(0, 11)
  const def = players.filter((p) => !p.mate).slice(0, 11)
  const out: Pt[] = []

  // Kickoff: a special-teams wall, not a fake scrimmage.
  if (phase === 'restart') {
    const kick = off.length ? off : Array.from({ length: 6 }, () => ({ x: 30, y: 50, mate: true }))
    kick.forEach((p, i) => out.push({ x: 30, y: 10 + (i * 80) / Math.max(kick.length - 1, 1), mate: true }))
    const rec = def.length ? def : Array.from({ length: 6 }, () => ({ x: 55, y: 50, mate: false }))
    const deep = rankByX(rec, 1).slice(0, 1)
    rec.forEach((p, i) => {
      if (deep.includes(p)) out.push({ x: 82, y: 50, mate: false })
      else out.push({ x: 55, y: 20 + (i * 60) / Math.max(rec.length - 1, 1), mate: false })
    })
    return finalize(out, 4, 96, 6, 94)
  }

  let losX = clamp(18 + (ev.x / 100) * 64, 22, 80)
  if (phase === 'score') losX = 84
  if (phase === 'penalty') losX = 80

  // OFFENSE buckets by centrality / depth.
  const oCentral = rankByCentral(off)
  const oLine = oCentral.slice(0, 5)
  const rest = oCentral.slice(5)
  const wr = rankByCentral(rest).reverse().slice(0, Math.min(3, rest.length)) // widest
  const backs = rest.filter((p) => !wr.includes(p))
  const qb = rankByX(backs, -1)[0] // deepest central
  const rbs = backs.filter((p) => p !== qb)

  const motion = phase === 'live' ? (ev.x / 100) * 8 : 0

  oLine.forEach((p, k) => out.push({ x: losX - 1.5, y: 50 + (k - 2) * 6, mate: true }))
  if (qb) out.push({ x: phase === 'penalty' ? 70 : losX - 7, y: 50, mate: true })
  rbs.forEach((p, j) => out.push({ x: losX - 12, y: rbs.length > 1 ? 50 + (j ? 5 : -5) : 50, mate: true }))
  wr.forEach((p) => {
    const side = p.y < 50 ? -1 : 1
    const baseY = 50 + side * (32 + (Math.abs(p.y - 50) / 50) * 10)
    const x = phase === 'score' ? clamp(92, 88, 96) : losX - 0.5 + motion
    out.push({ x: phase === 'penalty' ? 78 : x, y: phase === 'penalty' ? 50 + side * 8 : baseY, mate: true })
  })
  if (phase === 'penalty' && qb) out.push({ x: 73, y: 50, mate: true }) // holder
  if (phase === 'score' && (rbs[0] || wr[0])) out.push({ x: 94, y: 50, mate: true }) // ball carrier in EZ

  // DEFENSE mirrored on the far side of the line.
  const dSorted = rankByX(def, 1)
  const dLine = nearestN(rankByCentral(def), ev, Math.min(4, def.length))
  const dRest = dSorted.filter((p) => !dLine.includes(p))
  const safeties = rankByX(dRest, 1).slice(0, Math.min(2, dRest.length))
  const mids = dRest.filter((p) => !safeties.includes(p))

  dLine.forEach((p, k) => out.push({ x: phase === 'score' ? 86 : losX + 2, y: 50 + (k - (dLine.length - 1) / 2) * 7, mate: false }))
  mids.forEach((p, k) => {
    const side = p.y < 50 ? -1 : 1
    const isCorner = Math.abs(p.y - 50) > 28
    if (isCorner) out.push({ x: losX + 3 + motion * 0.8, y: 50 + side * 34, mate: false })
    else out.push({ x: losX + 8, y: 50 + (k - (mids.length - 1) / 2) * 12, mate: false })
  })
  safeties.forEach((p, j) => out.push({ x: clamp(losX + 20, losX + 12, 86), y: 50 + (j ? 12 : safeties.length > 1 ? -12 : 0), mate: false }))

  return finalize(out, 4, 96, 6, 94)
}

// ---- basketball: 5v5 half court ----------------------------------------------
const RIM = { x: 94, y: 50 }
function basketballTransform(players: Pt[], ev: Ev, phase: Phase): Pt[] {
  let off = nearestN(players.filter((p) => p.mate), ev, 5)
  let def = nearestN(players.filter((p) => !p.mate), ev, 5)
  const out: Pt[] = []

  if (phase === 'restart' || ev.type === 'var_review' || ev.type === 'substitution') {
    off.forEach((p, i) => out.push({ x: 40 + (i % 2) * 4, y: 35 + i * 7 + (i % 2) * 2, mate: true }))
    def.forEach((p, i) => out.push({ x: 56 + (i % 2) * 4, y: 35 + i * 7 + (i % 2) * 2, mate: false }))
    return finalize(out, 2, 98, 8, 92)
  }

  const bx = clamp(50 + ev.x * 0.44, 50, 90)
  const by = clamp(20 + ev.y * 0.6, 22, 78)

  // offense slot template (dx from rim, negative = back toward center)
  const SLOTS = [
    { dx: -34, y: 50 },
    { dx: -22, y: 24 },
    { dx: -22, y: 76 },
    { dx: -9, y: 18 },
    { dx: -9, y: 82 },
  ]
  // assign: closest-to-ball -> S0, then split by soccer y to top/bottom
  const handler = nearestN(off, ev, 1)[0]
  const others = off.filter((p) => p !== handler)
  const top = [...others].sort((a, b) => a.y - b.y).slice(0, Math.ceil(others.length / 2))
  const bottom = others.filter((p) => !top.includes(p))
  const ordered: Pt[] = []
  if (handler) ordered.push(handler)
  ordered.push(top[0], bottom[0], top[1], bottom[1])
  const offFinal: Pt[] = []
  ordered.forEach((p, i) => {
    if (!p) return
    const s = SLOTS[i]
    const slotX = RIM.x + s.dx
    const fx = clamp(slotX * 0.7 + bx * 0.3, 54, 92)
    const fy = clamp(s.y * 0.85 + by * 0.15, 16, 84)
    offFinal.push({ x: fx, y: fy, mate: true })
  })

  // phase overrides for scoring
  if (phase === 'score') {
    offFinal.forEach((p, i) => out.push({ x: i === 0 ? 90 : 84, y: i === 0 ? 50 : i % 2 ? 40 : 60, mate: true }))
    def.forEach((p, i) => out.push({ x: 90, y: 42 + (i % 3) * 8, mate: false }))
    return finalize(out, 2, 98, 8, 92)
  }
  if (phase === 'penalty') {
    out.push({ x: 76, y: 50, mate: true }) // shooter at the line
    const lane = [
      { x: 84, y: 40 },
      { x: 84, y: 60 },
      { x: 80, y: 38 },
      { x: 80, y: 62 },
    ]
    const rest = [...offFinal.slice(1), ...def]
    rest.forEach((p, i) => lane[i] && out.push({ x: lane[i].x, y: lane[i].y, mate: p.mate }))
    return finalize(out, 2, 98, 8, 92)
  }

  out.push(...offFinal)
  // defense: paired goal-side
  const dOrdered = [nearestN(def, ev, 1)[0], ...[...def].sort((a, b) => a.y - b.y)].filter(Boolean)
  offFinal.forEach((o, i) => {
    const dp = dOrdered[i]
    if (!dp) return
    let dx = o.x * 0.55 + RIM.x * 0.45 + 2
    const dy = o.y * 0.8 + 50 * 0.2
    if (Math.abs(dx - o.x) < 3) dx += 3
    out.push({ x: clamp(dx, 58, 96), y: clamp(dy, 14, 86), mate: false })
  })

  return finalize(out, 2, 98, 8, 92)
}

// ---- cricket: batsmen + bowler + fielding ring -------------------------------
function onRing(a: number, rx: number, ry: number, cx = 50, cy = 50) {
  return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) }
}
function cricketTransform(players: Pt[], ev: Ev, phase: Phase): Pt[] {
  const R_IN = 22
  const R_OUT = 42
  const fielders = players.filter((p) => !p.mate)
  const batting = players.filter((p) => p.mate)
  const fSorted = [...fielders].sort((a, b) => d2(a, ev) - d2(b, ev))

  // fixed anchors so it always reads as cricket
  const keeper: Pt = { x: 50, y: 78, mate: false }
  const bowler: Pt = { x: 50, y: phase === 'penalty' ? 20 : 22, mate: false }
  const slip: Pt = { x: 57, y: 76, mate: false }

  // 2 batsmen
  const bats = nearestN(batting, ev, 2)
  const striker: Pt = { x: phase === 'score' ? 46 : phase === 'penalty' ? 47 : 49, y: phase === 'score' ? 64 : phase === 'penalty' ? 66 : 68, mate: true }
  const nonStriker: Pt = { x: 50, y: 32, mate: true }
  void bats

  // ring fielders = remaining, padded to 8 (so total fielders = 11)
  const ringSrc = fSorted.slice(3)
  const ring: Pt[] = []
  const m = 8
  const spread = phase === 'penalty' ? 1.12 : 1
  for (let k = 0; k < m; k++) {
    const f = ringSrc[k]
    const evenAng = -Math.PI / 2 + 2 * Math.PI * (k / m)
    let ang = evenAng
    let sr = 0.7
    if (f) {
      const ax = f.x - 50
      const ay = f.y - 50
      ang = Math.atan2(ay, ax) * 0.45 + evenAng * 0.55
      sr = Math.min(1, Math.hypot(ax, ay) / 50)
    }
    const rx = clamp((R_IN + (R_OUT - R_IN) * sr) * spread, R_IN, R_OUT)
    const ry = rx
    let pos = onRing(ang, rx, ry)
    if (Math.abs(pos.x - 50) < 7 && pos.y > 26 && pos.y < 74) pos.x += pos.x >= 50 ? 9 : -9
    ring.push({ x: pos.x, y: pos.y, mate: false })
  }

  const out = [striker, nonStriker, bowler, keeper, slip, ...ring]

  // overlap guard
  for (let i = 0; i < out.length; i++) {
    for (let j = i + 1; j < out.length; j++) {
      if (d2(out[i], out[j]) < 12) {
        out[j].x += 4
        out[j].y += 3
      }
    }
  }
  return finalize(out, 3, 97, 4, 96)
}

export function translatePositions(rawPlayers: Pt[] | undefined, rawEvent: Partial<Ev> | undefined, sportId: SportId): Pt[] {
  const players = normalizePlayers(rawPlayers)
  const ev = normalizeEvent(rawEvent)
  const phase = classifyEvent(ev.type)
  if (sportId === 'football') return footballTransform(players, ev, phase)
  if (sportId === 'basketball') return basketballTransform(players, ev, phase)
  return cricketTransform(players, ev, phase)
}

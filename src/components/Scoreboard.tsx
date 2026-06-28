import type { Match, MatchEvent } from '../data/types'

function clock(t: number): string {
  const m = Math.floor(t / 60)
  if (m <= 45) return `${Math.min(m, 45)}'`
  if (m <= 47) return `45+${m - 45}'`
  if (m <= 90) return `${m}'`
  if (m <= 120) return `${m}'`
  return `${m}'`
}

function TeamBadge({ abbr, color, textColor }: { abbr: string; color: string; textColor: string }) {
  return (
    <span
      className="grid h-8 w-11 place-items-center rounded-lg text-[12px] font-black tracking-wide shadow-sm"
      style={{ background: color, color: textColor }}
    >
      {abbr}
    </span>
  )
}

export function Scoreboard({ match, t, latest }: { match: Match; t: number; latest: MatchEvent | null }) {
  const [h, a] = latest ? latest.score : [0, 0]
  const ended = latest?.type === 'fulltime'
  const half = latest?.type === 'halftime'
  return (
    <div className="glass flex items-center gap-3 rounded-2xl px-3 py-2 shadow-sm">
      <TeamBadge abbr={match.home.abbr} color={match.home.color} textColor={match.home.textColor} />
      <div className="flex items-center gap-2 rounded-xl bg-[#0a1633] px-3 py-1">
        <span className="text-xl font-black tabular-nums text-white">{h}</span>
        <span className="text-white/40">:</span>
        <span className="text-xl font-black tabular-nums text-white">{a}</span>
      </div>
      <TeamBadge abbr={match.away.abbr} color={match.away.color} textColor={match.away.textColor} />
      <span className="ml-1 min-w-[52px] rounded-lg bg-[#00c389]/15 px-2 py-1 text-center text-xs font-black tabular-nums text-[#03875f]">
        {ended ? 'FT' : half ? 'HT' : clock(t)}
      </span>
    </div>
  )
}

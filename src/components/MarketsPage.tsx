import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { SPORTS, type SportId } from '../data/sports'
import {
  researchTeam,
  fetchKalshiMarkets,
  fetchLatestMatch,
  impliedYesCents,
  type TeamResearch,
  type KalshiMarket,
  type KalshiMatchup,
  type LatestMatch,
} from '../lib/markets'
import { Icon } from './Icon'
import { SportIcon } from './SportIcon'

const QUICK_TEAMS = ['United States', 'Brazil', 'Argentina', 'France', 'England', 'Spain', 'Germany', 'Portugal']

const MOMENTUM_STYLE: Record<string, string> = {
  hot: 'bg-[#ff2d78]/15 text-[#d11f63]',
  steady: 'bg-[#0b5fff]/12 text-[#0b5fff]',
  cold: 'bg-[#0a1633]/8 text-[#0a1633]/60',
}

function freshDate(a: TeamResearch | null, b: TeamResearch | null): string | null {
  const all = [...(a?.sources ?? []), ...(b?.sources ?? [])].map((s) => s.age).filter(Boolean) as string[]
  if (!all.length) return null
  const latest = all.sort().reverse()[0]
  return latest.slice(0, 10)
}

export function MarketsPage({ sportId }: { sportId: SportId }) {
  const sport = SPORTS[sportId]
  const [teamA, setTeamA] = useState('South Africa')
  const [teamB, setTeamB] = useState('Canada')
  const [resA, setResA] = useState<TeamResearch | null>(null)
  const [resB, setResB] = useState<TeamResearch | null>(null)
  const [loading, setLoading] = useState(false)
  const [markets, setMarkets] = useState<KalshiMarket[]>([])
  const [matchup, setMatchup] = useState<KalshiMatchup>({ found: false })
  const [featured, setFeatured] = useState<KalshiMatchup>({ found: false })
  const [latest, setLatest] = useState<LatestMatch | null>(null)

  const [betSide, setBetSide] = useState<'A' | 'B'>('A')
  const [stake, setStake] = useState(10)
  const [placed, setPlaced] = useState<string | null>(null)

  const runWith = useCallback(async (a: string, b: string) => {
    setTeamA(a)
    setTeamB(b)
    setLoading(true)
    setPlaced(null)
    setResA(null)
    setResB(null)
    // Pull live Kalshi odds for this exact matchup alongside the form research.
    fetchKalshiMarkets([a.toLowerCase(), b.toLowerCase()]).then((r) => {
      setMarkets(r.markets)
      setMatchup(r.matchup)
      setFeatured(r.featured)
    })
    const [ra, rb] = await Promise.all([researchTeam(a), researchTeam(b)])
    setResA(ra)
    setResB(rb)
    setLoading(false)
  }, [])

  const run = useCallback(() => runWith(teamA, teamB), [runWith, teamA, teamB])

  useEffect(() => {
    // Default to a game that is actually trading on Kalshi right now, so the
    // market opens on LIVE odds instead of a finished matchup's estimate.
    ;(async () => {
      const probe = await fetchKalshiMarkets(['south africa', 'canada'])
      setFeatured(probe.featured)
      if (probe.matchup.found) {
        runWith('South Africa', 'Canada')
      } else if (probe.featured.found && probe.featured.teamAName && probe.featured.teamBName) {
        runWith(probe.featured.teamAName, probe.featured.teamBName)
      } else {
        runWith('South Africa', 'Canada')
      }
    })()
    fetchLatestMatch().then(setLatest)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Prefer real Kalshi orderbook prices; fall back to the Nebius-derived estimate.
  const kalshiA = matchup.found ? matchup.teamA?.yes ?? null : null
  const kalshiB = matchup.found ? matchup.teamB?.yes ?? null : null
  const liveKalshi = kalshiA != null && kalshiB != null
  const estA = resA && resB ? impliedYesCents(resA.rating, resB.rating) : 50
  const yesA = liveKalshi ? (kalshiA as number) : estA
  const yesB = liveKalshi ? (kalshiB as number) : 100 - estA
  const betTeam = betSide === 'A' ? teamA : teamB
  const betPrice = betSide === 'A' ? yesA : yesB
  const contracts = betPrice > 0 ? Math.floor((stake * 100) / betPrice) : 0
  const updated = useMemo(() => freshDate(resA, resB), [resA, resB])

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#0a1633]">Prediction Market</h1>
          <p className="text-sm text-[#0a1633]/60">
            Live soccer form from you.com, translated by Nebius into {sport.name.toLowerCase()}, then bet on Kalshi.
          </p>
        </div>
        {updated && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#03875f] ring-1 ring-[#00c389]/30">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00c389] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#00c389]" />
            </span>
            Live data, updated {updated}
          </span>
        )}
      </div>

      {latest?.available && latest.homeTeam && (
        <FeaturedMatch latest={latest} onLoad={() => runWith(latest.homeTeam!, latest.awayTeam!)} />
      )}

      <div className="card mb-5 rounded-2xl p-3">
        <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
          <TeamInput value={teamA} onChange={setTeamA} />
          <span className="text-center text-xs font-black text-[#0a1633]/40">VS</span>
          <TeamInput value={teamB} onChange={setTeamB} />
          <button
            onClick={run}
            disabled={loading}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0b5fff] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#0a54e6] disabled:opacity-50"
          >
            <Icon name="search" size={15} />
            {loading ? 'Researching' : 'Research'}
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {QUICK_TEAMS.map((t) => (
            <button
              key={t}
              onClick={() => (teamA === t || teamB === t ? null : setTeamB(t))}
              className="rounded-full border border-[#0a1633]/10 bg-white px-2.5 py-1 text-[11px] font-medium text-[#0a1633]/70 hover:border-[#0b5fff] hover:text-[#0b5fff]"
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ResearchCard res={resA} loading={loading} sportId={sportId} accent="#0b5fff" />
        <ResearchCard res={resB} loading={loading} sportId={sportId} accent="#ff2d78" />
      </div>

      {/* derived market + bet slip */}
      <div className="card mt-5 rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-[0.16em] text-[#0a1633]/50">Who wins</h2>
          {liveKalshi ? (
            <a
              href={matchup.teamA?.url ?? 'https://kalshi.com/markets?category=Sports'}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#00c389]/12 px-2 py-0.5 text-[10px] font-bold text-[#03875f] hover:bg-[#00c389]/20"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00c389] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#00c389]" />
              </span>
              live Kalshi orderbook
            </a>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#7c3aed]/12 px-2 py-0.5 text-[10px] font-bold text-[#6d28d9]">
              <Icon name="spark" size={12} /> estimated from Nebius form ratings
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <PriceTile team={teamA} cents={yesA} active={betSide === 'A'} onClick={() => setBetSide('A')} />
          <PriceTile team={teamB} cents={yesB} active={betSide === 'B'} onClick={() => setBetSide('B')} />
        </div>
        {liveKalshi && matchup.tie?.yes != null && (
          <p className="mt-2 text-center text-[11px] text-[#0a1633]/45">
            Draw (regulation) trading at <span className="font-bold text-[#0a1633]/70">{matchup.tie.yes}c</span> on Kalshi
          </p>
        )}
        {!liveKalshi && featured.found && featured.teamAName && featured.teamBName && (
          <button
            onClick={() => runWith(featured.teamAName!, featured.teamBName!)}
            className="mt-3 flex w-full items-center justify-between gap-3 rounded-xl bg-[#00c389]/8 px-3 py-2.5 text-left ring-1 ring-[#00c389]/25 transition hover:bg-[#00c389]/14"
          >
            <span className="text-[12px] text-[#0a1633]/70">
              <span className="font-bold text-[#0a1633]">{teamA} vs {teamB}</span> isn't trading on Kalshi right now. Load a live market:
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#03875f] px-3 py-1.5 text-[12px] font-bold text-white">
              {featured.teamAName} vs {featured.teamBName}
              <Icon name="search" size={13} />
            </span>
          </button>
        )}

        <div className="mt-4 rounded-xl bg-[#f6f8ff] p-3 ring-1 ring-[#0a1633]/8">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#0a1633]/45">Backing</label>
              <div className="rounded-lg bg-white px-3 py-2 text-sm font-bold text-[#0a1633] ring-1 ring-[#0a1633]/10">
                {betTeam}, Yes at {betPrice} cents
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#0a1633]/45">Stake (USD)</label>
              <input
                type="number"
                min={1}
                value={stake}
                onChange={(e) => setStake(Math.max(1, Number(e.target.value) || 0))}
                className="w-24 rounded-lg border border-[#0a1633]/12 bg-white px-3 py-2 text-sm text-[#0a1633] focus:border-[#0b5fff] focus:outline-none"
              />
            </div>
            <div className="text-sm text-[#0a1633]/60">
              <div>
                About <span className="font-bold text-[#0a1633]">{contracts}</span> contracts
              </div>
              <div>
                Max payout <span className="font-bold text-[#03875f]">${contracts.toFixed(2)}</span>
              </div>
            </div>
            <button
              onClick={() => setPlaced(`Demo order placed. $${stake} on ${betTeam} at ${betPrice} cents, up to $${contracts.toFixed(2)} if they win.`)}
              className="ml-auto flex items-center gap-1.5 rounded-xl bg-[#7c3aed] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#6d28d9]"
            >
              <Icon name="bet" size={16} /> Place bet
            </button>
          </div>
          <AnimatePresence>
            {placed && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#7c3aed]/8 px-3 py-2"
              >
                <span className="text-[13px] font-medium text-[#5b21b6]">{placed}</span>
                <a
                  href="https://kalshi.com/markets?category=Sports"
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 rounded-lg bg-[#0a1633] px-3 py-1.5 text-[12px] font-bold text-white hover:bg-[#1a2747]"
                >
                  Open on Kalshi
                </a>
              </motion.div>
            )}
          </AnimatePresence>
          <p className="mt-2 text-[10px] text-[#0a1633]/45">
            Demo order, not a real trade.{' '}
            {liveKalshi ? 'Prices are live from the Kalshi orderbook.' : 'Prices are an estimate from live form research.'}{' '}
            Real World Cup contracts are below.
          </p>
        </div>
      </div>

      {/* real kalshi markets */}
      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between px-1">
          <h2 className="text-sm font-bold uppercase tracking-[0.16em] text-[#0a1633]/50">Live World Cup markets on Kalshi</h2>
          <span className="text-[11px] font-semibold text-[#0a1633]/40">{markets.length} contracts</span>
        </div>
        {markets.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#0a1633]/15 p-4 text-center text-xs text-[#0a1633]/45">
            Loading real Kalshi contracts
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {markets.map((m) => (
              <a
                key={m.ticker}
                href={m.url}
                target="_blank"
                rel="noreferrer"
                className="card flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:ring-2 hover:ring-[#0b5fff]/30"
              >
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-bold text-[#0a1633]">{m.title}</div>
                  <div className="truncate text-[11px] text-[#0a1633]/45">{m.ticker}</div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-black text-[#03875f]">{m.yes != null ? `${m.yes}c` : 'open'}</div>
                  <div className="text-[10px] text-[#0a1633]/45">Yes</div>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function FeaturedMatch({ latest, onLoad }: { latest: LatestMatch; onLoad: () => void }) {
  const live = latest.status === 'Live'
  return (
    <div className="mb-4 overflow-hidden rounded-2xl bg-[#0a1633] p-4 text-white shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${live ? 'bg-[#ff2d78]' : 'bg-white/15'}`}>
              {live && (
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
                </span>
              )}
              {latest.status ?? 'Latest'}
            </span>
            <span className="text-[11px] font-medium text-white/55">{latest.stage}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="truncate text-lg font-extrabold">{latest.homeTeam}</span>
            <span className="rounded-lg bg-white/12 px-2.5 py-0.5 text-base font-black tabular-nums">{latest.score}</span>
            <span className="truncate text-lg font-extrabold">{latest.awayTeam}</span>
          </div>
          {latest.headline && <p className="mt-1 truncate text-[12px] text-white/60">{latest.headline}</p>}
        </div>
        <button
          onClick={onLoad}
          className="shrink-0 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0a1633] transition hover:bg-white/90"
        >
          Research this matchup
        </button>
      </div>
      {latest.source && (
        <a href={latest.source.url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-[11px] text-white/45 hover:text-white/70 hover:underline">
          via you.com, {latest.source.title}
        </a>
      )}
    </div>
  )
}

function TeamInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="flex-1 rounded-xl border border-[#0a1633]/12 bg-white px-3 py-2.5 text-sm font-bold text-[#0a1633] focus:border-[#0b5fff] focus:outline-none"
    />
  )
}

function PriceTile({ team, cents, active, onClick }: { team: string; cents: number; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
        active ? 'border-[#0b5fff] bg-[#0b5fff]/6' : 'border-[#0a1633]/10 bg-white hover:border-[#0a1633]/25'
      }`}
    >
      <div>
        <div className="text-sm font-bold text-[#0a1633]">{team}</div>
        <div className="text-[11px] text-[#0a1633]/45">to win, Yes</div>
      </div>
      <div className="text-right">
        <div className="text-2xl font-black text-[#03875f]">{cents}c</div>
        <div className="text-[10px] text-[#0a1633]/45">{cents}% implied</div>
      </div>
    </button>
  )
}

function ResearchCard({ res, loading, sportId, accent }: { res: TeamResearch | null; loading: boolean; sportId: SportId; accent: string }) {
  if (loading || !res) {
    return (
      <div className="card rounded-2xl p-4">
        <div className="shimmer mb-3 h-5 w-1/3 rounded" />
        <div className="shimmer mb-2 h-3 w-full rounded" />
        <div className="shimmer mb-4 h-3 w-3/4 rounded" />
        <div className="shimmer h-16 w-full rounded" />
      </div>
    )
  }
  const order: SportId[] = ['basketball', 'football', 'cricket']
  return (
    <div className="card rounded-2xl p-4">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-7 w-1.5 rounded-full" style={{ background: accent }} />
          <h3 className="text-lg font-extrabold text-[#0a1633]">{res.team}</h3>
        </div>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${MOMENTUM_STYLE[res.momentum] ?? MOMENTUM_STYLE.steady}`}>
          {res.momentum}
        </span>
      </div>

      <div className="mb-3">
        <div className="mb-1 flex items-center justify-between text-[11px] text-[#0a1633]/55">
          <span>Form rating</span>
          <span className="font-bold text-[#0a1633]">{res.rating} of 100</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#0a1633]/8">
          <div className="h-full rounded-full" style={{ width: `${res.rating}%`, background: accent }} />
        </div>
      </div>

      <p className="mb-3 text-[13px] leading-relaxed text-[#0a1633]/70">{res.summary}</p>

      <div className="space-y-1.5">
        {order.map((id) => {
          const s = SPORTS[id]
          const highlight = id === sportId
          return (
            <div
              key={id}
              className={`flex items-start gap-2 rounded-lg border px-2.5 py-1.5 text-[12px] ${
                highlight ? 'border-[#0b5fff]/40 bg-[#0b5fff]/5 text-[#0a1633]' : 'border-[#0a1633]/8 bg-[#f6f8ff] text-[#0a1633]/65'
              }`}
            >
              <span className="mt-0.5 shrink-0 text-[#0a1633]/60">
                <SportIcon id={s.id} size={14} tone="dark" />
              </span>
              <span>{res.translations[id]}</span>
            </div>
          )
        })}
      </div>

      {res.fallback && <p className="mt-2 text-[10px] text-[#9a7400]">Live research limited, shown as an estimate.</p>}

      {res.sources.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-[11px] font-semibold text-[#0a1633]/50 hover:text-[#0a1633]">
            {res.sources.length} sources from you.com
          </summary>
          <ul className="mt-1.5 space-y-1">
            {res.sources.slice(0, 5).map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noreferrer" className="line-clamp-1 text-[11px] text-[#0b5fff] hover:underline">
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}

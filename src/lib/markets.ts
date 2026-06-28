import { callFunction } from './insforge'

export interface TeamResearch {
  team: string
  summary: string
  rating: number
  momentum: 'hot' | 'steady' | 'cold' | string
  translations: { basketball: string; football: string; cricket: string }
  sources: { title: string; url: string; description?: string; age?: string }[]
  fallback: boolean
  error?: string
}

export interface KalshiMarket {
  ticker: string
  title: string
  subtitle: string
  yes: number | null
  no: number | null
  last: number | null
  volume: number
  url: string
}

export interface KalshiOutcome {
  label: string
  yes: number | null
  ticker: string
  url: string
}

export interface KalshiMatchup {
  found: boolean
  title?: string
  teamAName?: string
  teamBName?: string
  closeTime?: string | null
  teamA?: KalshiOutcome | null
  teamB?: KalshiOutcome | null
  tie?: KalshiOutcome | null
  source?: string
}

const UNAVAILABLE = 'Live form not available yet.'

function emptyResearch(team: string, error?: string): TeamResearch {
  return {
    team,
    summary: 'Research is still loading. Try the Research button again.',
    rating: 50,
    momentum: 'steady',
    translations: { basketball: UNAVAILABLE, football: UNAVAILABLE, cricket: UNAVAILABLE },
    sources: [],
    fallback: true,
    error,
  }
}

export async function researchTeam(team: string, attempt = 0): Promise<TeamResearch> {
  try {
    const d = await callFunction<Partial<TeamResearch>>('research', { team })
    // The research function takes two external calls; on a cold/slow miss it can
    // return fallback. Retry once before giving up.
    if ((d.fallback || !d.translations) && attempt < 1) {
      return researchTeam(team, attempt + 1)
    }
    if (!d.summary && !d.translations) return emptyResearch(team, d.error)
    return {
      team,
      summary: d.summary ?? UNAVAILABLE,
      rating: typeof d.rating === 'number' ? d.rating : 50,
      momentum: d.momentum ?? 'steady',
      translations: d.translations ?? { basketball: UNAVAILABLE, football: UNAVAILABLE, cricket: UNAVAILABLE },
      sources: d.sources ?? [],
      fallback: Boolean(d.fallback),
      error: d.error,
    }
  } catch (err) {
    if (attempt < 1) return researchTeam(team, attempt + 1)
    return emptyResearch(team, String(err))
  }
}

export interface LatestMatch {
  available: boolean
  homeTeam?: string
  awayTeam?: string
  score?: string
  status?: string
  stage?: string
  headline?: string
  source?: { title: string; url: string; age?: string } | null
}

export async function fetchLatestMatch(): Promise<LatestMatch> {
  try {
    return await callFunction<LatestMatch>('latest', {})
  } catch {
    return { available: false }
  }
}

export interface KalshiResult {
  markets: KalshiMarket[]
  matchup: KalshiMatchup
  featured: KalshiMatchup
}

export async function fetchKalshiMarkets(prefer: string[] = []): Promise<KalshiResult> {
  try {
    const d = await callFunction<{ markets?: KalshiMarket[]; matchup?: KalshiMatchup; featured?: KalshiMatchup }>('kalshi', { prefer })
    return {
      markets: d.markets ?? [],
      matchup: d.matchup ?? { found: false },
      featured: d.featured ?? { found: false },
    }
  } catch {
    return { markets: [], matchup: { found: false }, featured: { found: false } }
  }
}

/** Convert two strength ratings into Kalshi-style "Yes" cents for team A winning. */
export function impliedYesCents(ratingA: number, ratingB: number): number {
  // Logistic on the rating gap, then leave ~8c total for the draw/vig.
  const gap = (ratingA - ratingB) / 18
  const pA = 1 / (1 + Math.exp(-gap))
  const cents = Math.round(pA * 84) + 8 // 8..92
  return Math.max(5, Math.min(95, cents))
}

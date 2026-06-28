// Crossover, Kalshi World Cup market proxy.
// Reads REAL open World Cup contracts from Kalshi's public API.
//
// Important: for these low-liquidity World Cup markets the /markets summary
// fields (yes_ask, last_price, volume) come back null. The live price actually
// lives in each market's ORDERBOOK (orderbook_fp.yes_dollars / no_dollars), so
// we read the orderbook to derive the true implied "Yes" cents. We also locate
// the actual match-winner market ("X vs Y Winner?") for the requested teams so
// the UI can price WHO WINS straight off Kalshi instead of an estimate.
//
// Read-only public data, no Kalshi auth required. Placing a real order needs the
// user's own Kalshi account, so the UI deep-links out for that.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
}

const BASE = 'https://api.elections.kalshi.com/trade-api/v2'

interface KMarket {
  ticker: string
  title: string
  yes_sub_title?: string
  yes_ask?: number
  yes_bid?: number
  last_price?: number
  volume?: number
  open_interest?: number
  close_time?: string
}

async function getJson(url: string): Promise<Record<string, unknown>> {
  const resp = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!resp.ok) throw new Error(`Kalshi ${resp.status}`)
  return resp.json()
}

/** Best (highest) bid price, in cents, from a full-precision dollar ladder. */
function bestBidCents(levels: unknown): number | null {
  if (!Array.isArray(levels) || levels.length === 0) return null
  let best = -1
  for (const lvl of levels as [string, string][]) {
    const p = Number(lvl?.[0])
    if (Number.isFinite(p) && p > best) best = p
  }
  return best >= 0 ? Math.round(best * 100) : null
}

/**
 * Derive the live implied "Yes" price (cents) for one market from its orderbook.
 * yes_bid  = best resting Yes buy.  yes_ask = 100 - best resting No buy.
 * We return the mid when both sides exist, else whichever side we have.
 */
async function orderbookYesCents(ticker: string): Promise<number | null> {
  try {
    const d = await getJson(`${BASE}/markets/${ticker}/orderbook`)
    const fp = (d.orderbook_fp ?? {}) as Record<string, unknown>
    const yesBid = bestBidCents(fp.yes_dollars)
    const noBid = bestBidCents(fp.no_dollars)
    const yesAsk = noBid != null ? 100 - noBid : null
    if (yesBid != null && yesAsk != null) return Math.round((yesBid + yesAsk) / 2)
    if (yesAsk != null) return yesAsk
    if (yesBid != null) return yesBid
    return null
  } catch {
    return null
  }
}

/** Pull all open markets for a series (best-effort). */
async function seriesMarkets(seriesTicker: string): Promise<KMarket[]> {
  try {
    const data = await getJson(`${BASE}/markets?series_ticker=${seriesTicker}&status=open&limit=400`)
    return (data.markets as KMarket[]) ?? []
  } catch {
    return []
  }
}

interface Outcome {
  label: string
  yes: number | null
  ticker: string
  url: string
}

/** "Brazil vs Japan Winner?" -> ["Brazil", "Japan"] */
function teamsFromTitle(title: string): [string, string] | null {
  const m = title.match(/^(.*?)\s+vs\s+(.*?)\s+Winner\?/i)
  if (!m) return null
  return [m[1].trim(), m[2].trim()]
}

/** The shared matchup prefix of a winner ticker, e.g. KXWCGAME-26JUN28RSACAN. */
function matchupPrefix(ticker: string): string {
  return ticker.split('-').slice(0, 2).join('-')
}

/**
 * Price one game's winner outcomes (team A / team B / tie) off their live
 * orderbooks and return a matchup object the UI can render directly.
 */
async function buildMatchup(group: KMarket[]): Promise<Record<string, unknown> | null> {
  if (group.length === 0) return null
  const names = teamsFromTitle(group[0].title)
  if (!names) return null
  const [nameA, nameB] = names

  const priced = await Promise.all(group.map(async (m) => ({ m, yes: await orderbookYesCents(m.ticker) })))

  // Each outcome's title names BOTH teams, so disambiguate on yes_sub_title
  // ("Reg Time: Brazil" / "Reg Time: Japan" / "Reg Time: Tie").
  const isTie = (p: (typeof priced)[number]) => /tie|draw/i.test(p.m.yes_sub_title ?? '')
  const outcomeFor = (name: string): Outcome | null => {
    const term = name.toLowerCase()
    const hit = priced.find((p) => !isTie(p) && (p.m.yes_sub_title ?? '').toLowerCase().includes(term))
    if (!hit) return null
    return {
      label: hit.m.yes_sub_title ?? hit.m.title,
      yes: hit.yes,
      ticker: hit.m.ticker,
      url: `https://kalshi.com/markets/${hit.m.ticker}`,
    }
  }

  const teamA = outcomeFor(nameA)
  const teamB = outcomeFor(nameB)
  if (!teamA && !teamB) return null
  const tie = priced.find(isTie)

  return {
    found: true,
    title: group[0].title,
    teamAName: nameA,
    teamBName: nameB,
    closeTime: group[0].close_time ?? null,
    teamA,
    teamB,
    tie: tie ? { label: 'Tie', yes: tie.yes, ticker: tie.m.ticker, url: `https://kalshi.com/markets/${tie.m.ticker}` } : null,
    source: 'kalshi-orderbook',
  }
}

/** True when both teams have a real orderbook price (i.e. a tradable, live game). */
function isLive(m: Record<string, unknown> | null): boolean {
  if (!m) return false
  const a = (m.teamA as Outcome | null)?.yes
  const b = (m.teamB as Outcome | null)?.yes
  return a != null && b != null
}

/** Group winner markets by their shared matchup prefix. */
function groupByMatchup(winners: KMarket[]): KMarket[][] {
  const byPrefix = new Map<string, KMarket[]>()
  for (const m of winners) {
    const key = matchupPrefix(m.ticker)
    const arr = byPrefix.get(key) ?? []
    arr.push(m)
    byPrefix.set(key, arr)
  }
  return [...byPrefix.values()]
}

export default async function (req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders })

  // Optional: caller can bias which markets we prefer (e.g. team names).
  let prefer: string[] = []
  if (req.method === 'POST') {
    try {
      const b = await req.json()
      if (Array.isArray(b?.prefer)) prefer = b.prefer.map((s: string) => String(s).toLowerCase()).filter(Boolean)
    } catch {
      /* ignore */
    }
  }

  try {
    // Only OPEN winner markets are tradable/priced. A finished game's markets
    // drop out of this set, which is why we also surface a live `featured` game.
    const games = await seriesMarkets('KXWCGAME')
    const winners = games.filter((m) => /winner\?/i.test(m.title))
    const groups = groupByMatchup(winners)

    // 1. Headline: real odds for the REQUESTED teams, if that game is still open.
    let matchup: Record<string, unknown> | null = null
    if (prefer.length >= 2) {
      const wanted = groups.find((g) => {
        const t = g[0].title.toLowerCase()
        return prefer.every((p) => t.includes(p))
      })
      if (wanted) matchup = await buildMatchup(wanted)
    }

    // 2. Featured: a currently-live game with real prices, so the app always has
    //    something live to show even when the requested matchup is over. Reuse
    //    the requested matchup if it is itself live.
    let featured: Record<string, unknown> | null = isLive(matchup) ? matchup : null
    if (!featured) {
      for (const g of groups) {
        const built = await buildMatchup(g)
        if (isLive(built)) {
          featured = built
          break
        }
      }
    }

    // 3. A list of nearby real World Cup markets, priced off their orderbooks.
    const ranked = [...winners].sort((a, b) => {
      const score = (m: KMarket) =>
        prefer.some((p) => m.title.toLowerCase().includes(p)) ? 1000 : 0
      return score(b) - score(a)
    })
    const top = ranked.slice(0, 12)
    const pricedTop = await Promise.all(
      top.map(async (m) => {
        const yes = m.yes_ask ?? m.last_price ?? (await orderbookYesCents(m.ticker))
        return {
          ticker: m.ticker,
          title: m.title,
          subtitle: m.yes_sub_title ?? '',
          yes,
          no: yes != null ? 100 - yes : null,
          last: m.last_price ?? null,
          volume: m.volume ?? 0,
          openInterest: m.open_interest ?? 0,
          closeTime: m.close_time ?? null,
          url: `https://kalshi.com/markets/${m.ticker}`,
        }
      }),
    )
    pricedTop.sort((a, b) => (b.yes != null ? 1 : 0) - (a.yes != null ? 1 : 0))

    return json({
      matchup: matchup ?? { found: false },
      featured: featured ?? { found: false },
      markets: pricedTop.slice(0, 10),
      count: winners.length,
    })
  } catch (e) {
    return json({ matchup: { found: false }, featured: { found: false }, markets: [], count: 0, error: String(e) })
  }
}

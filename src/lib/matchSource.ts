import { useEffect, useState } from 'react'
import { MATCH } from '../data/match'
import type { Match } from '../data/types'

export type MatchSourceId = 'demo' | 'real'

let realCache: Match | null = null

// The real match (Argentina vs France 2022 Final, StatsBomb data) is pre-baked
// into a static file so it loads instantly and reliably, no edge-function round
// trip. Regenerate with: functions invoke match > public/match-data.json
async function loadReal(): Promise<Match> {
  if (realCache) return realCache
  const res = await fetch('/match-data.json')
  if (!res.ok) throw new Error(`match-data ${res.status}`)
  realCache = (await res.json()) as Match
  return realCache
}

/** Provides the active match (scripted demo or the real StatsBomb final). */
export function useMatchSource(source: MatchSourceId) {
  const [match, setMatch] = useState<Match>(MATCH)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    if (source === 'demo') {
      setMatch(MATCH)
      setError(null)
      return
    }
    setLoading(true)
    loadReal()
      .then((m) => {
        if (!cancelled) {
          setMatch(m)
          setError(null)
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setError(String(e))
          setMatch(MATCH) // fall back to demo so the page still works
        }
      })
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [source])

  return { match, loading, error }
}

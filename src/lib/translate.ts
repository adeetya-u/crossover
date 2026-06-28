import { callFunction } from './insforge'
import { SPORTS, type Sport, type SportId } from '../data/sports'
import type { Match, MatchEvent } from '../data/types'

export interface TranslateResult {
  text: string
  /** true when the LLM was unavailable and we synthesized locally */
  fallback: boolean
}

/** Guarantee no em/en dashes reach the UI or the voice, whatever the model does. */
export function sanitize(text: string): string {
  return text
    .replace(/\s*[\u2014\u2013]\s*/g, ', ')
    .replace(/,\s*,/g, ',')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

async function invokeOnce(body: unknown): Promise<{ text?: string; fallback?: boolean; error?: string }> {
  try {
    return await callFunction('translate', body)
  } catch (err) {
    return { fallback: true, error: String(err) }
  }
}

// The edge function calls Nebius; a cold start or transient miss returns
// fallback. Retry once before giving up so live commentary stays online.
async function invoke(body: unknown): Promise<{ text?: string; fallback?: boolean; error?: string }> {
  const first = await invokeOnce(body)
  if (first.text && !first.fallback) return first
  const second = await invokeOnce(body)
  if (second.text && !second.fallback) return second
  return first.text ? first : second
}

/** Deterministic, always-works sentence built from the grounded analogy. */
function localTranslate(event: MatchEvent, sport: Sport): string {
  const a = sport.analogies[event.type]
  const crowdWhy: Record<string, string> = {
    roar: 'That’s why the stadium just erupted.',
    groan: 'That’s why you heard the whole crowd groan.',
    gasp: 'That’s why everyone gasped.',
    boo: 'That’s why the home crowd is booing.',
    whistle: 'That’s why you heard whistles around the ground.',
    ole: 'That’s why the crowd is chanting along.',
    silence: '',
  }
  const why = crowdWhy[event.crowd] ?? ''
  return `In ${sport.name} terms, this is basically a ${a.headline.toLowerCase()}, ${a.blurb} ${why}`.trim()
}

export async function translateEvent(event: MatchEvent, sportId: SportId, match: Match): Promise<TranslateResult> {
  const sport = SPORTS[sportId]
  const analogy = sport.analogies[event.type]
  const res = await invoke({
    mode: 'translate',
    sport: { id: sport.id, name: sport.name },
    analogy,
    event: {
      minute: event.minute,
      type: event.type,
      detail: event.detail,
      crowd: event.crowd,
      home: match.home.name,
      away: match.away.name,
      score: event.score,
      side: event.side,
    },
  })
  if (res.text && !res.fallback) return { text: sanitize(res.text), fallback: false }
  return { text: localTranslate(event, sport), fallback: true }
}

export async function askQuestion(
  question: string,
  sportId: SportId,
  recent: MatchEvent[],
): Promise<TranslateResult> {
  const sport = SPORTS[sportId]
  const res = await invoke({
    mode: 'ask',
    sport: { id: sport.id, name: sport.name },
    question,
    recent: recent.map((e) => ({ minute: e.minute, detail: e.detail })),
  })
  if (res.text && !res.fallback) return { text: sanitize(res.text), fallback: false }
  // Fallback: explain the most recent event.
  const last = recent[recent.length - 1]
  if (!last) return { text: 'Nothing has happened yet, the match is just getting going.', fallback: true }
  return { text: localTranslate(last, sport), fallback: true }
}

export async function whoToRootFor(sportId: SportId, match: Match, event: MatchEvent): Promise<TranslateResult> {
  const sport = SPORTS[sportId]
  const res = await invoke({
    mode: 'rootfor',
    sport: { id: sport.id, name: sport.name },
    event: {
      minute: event.minute,
      type: event.type,
      detail: event.detail,
      crowd: event.crowd,
      home: match.home.name,
      away: match.away.name,
      score: event.score,
      side: event.side,
    },
  })
  if (res.text && !res.fallback) return { text: sanitize(res.text), fallback: false }
  const [h, a] = event.score
  const trailing = h === a ? match.away.name : h > a ? match.away.name : match.home.name
  const lead = h === a ? 'It’s level' : `${h > a ? match.home.name : match.away.name} are ahead`
  return {
    text: `${lead}, so root for ${trailing}, like backing the team that’s down at halftime and chasing the comeback. Underdog stories are the most fun to watch.`,
    fallback: true,
  }
}

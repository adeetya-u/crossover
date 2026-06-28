import { callFunction } from './insforge'
import { sanitize } from './translate'
import type { SportId } from '../data/sports'
import { SPORTS } from '../data/sports'

export interface Segment {
  start: number // audio seconds
  end: number
  text: string
}

let cache: Segment[] | null = null

/** Load the broadcast transcript (generated from the match audio). */
export async function loadTranscript(): Promise<Segment[]> {
  if (cache) return cache
  try {
    const res = await fetch('/transcript.json')
    if (!res.ok) return []
    const data = await res.json()
    cache = (data as Segment[]).filter((s) => s.text && s.text.trim().length > 1)
    return cache
  } catch {
    return []
  }
}

/** Index of the segment active at a given audio time, or -1. */
export function activeSegment(segments: Segment[], t: number): number {
  for (let i = segments.length - 1; i >= 0; i--) {
    if (t >= segments[i].start) return i
  }
  return -1
}

/**
 * Merge consecutive transcript segments into larger windows (~spanSec of audio
 * each) so the voice service gets a fuller context chunk per call and speaks one
 * coherent line instead of cutting over itself on every tiny segment.
 */
export function buildWindows(segments: Segment[], spanSec = 11): Segment[] {
  const out: Segment[] = []
  let cur: Segment | null = null
  for (const s of segments) {
    if (!cur) {
      cur = { start: s.start, end: s.end, text: s.text }
    } else if (s.start - cur.start < spanSec) {
      cur.text = `${cur.text} ${s.text}`.trim()
      cur.end = s.end
    } else {
      out.push(cur)
      cur = { start: s.start, end: s.end, text: s.text }
    }
  }
  if (cur) out.push(cur)
  return out
}

/** Call the current moment as a play in the chosen sport. Returns null to skip. */
export async function translateCommentary(
  line: string,
  sportId: SportId,
  opts: { context?: string; eventHint?: string; teams?: string } = {},
): Promise<string | null> {
  const sport = SPORTS[sportId]
  try {
    const data = await callFunction<{ text?: string }>('translate', {
      mode: 'commentary',
      sport: { id: sport.id, name: sport.name },
      line,
      context: opts.context,
      eventHint: opts.eventHint,
      teams: opts.teams,
    })
    const text = data.text?.trim() ?? ''
    if (!text || /^skip$/i.test(text)) return null
    return sanitize(text)
  } catch {
    return null
  }
}

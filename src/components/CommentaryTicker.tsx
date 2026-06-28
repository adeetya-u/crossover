import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { SportId } from '../data/sports'
import { SPORTS } from '../data/sports'
import { activeSegment, buildWindows, translateCommentary, type Segment } from '../lib/transcript'
import { voice } from '../lib/voice'
import { EVENT_LABEL } from '../data/icons'
import type { MatchEvent } from '../data/types'
import { KICKOFF_OFFSET } from './AudioBroadcast'
import { SportIcon } from './SportIcon'

// Live commentary ticker. Real commentary is merged into ~11s windows so the AI
// voice gets a fuller context chunk and speaks one coherent call per window
// instead of cutting over itself. Grounded by nearby events (no fake touchdowns).
export function CommentaryTicker({
  segments,
  audioTime,
  sportId,
  events,
  teams,
  speak = false,
}: {
  segments: Segment[]
  audioTime: number
  sportId: SportId
  events: MatchEvent[]
  teams: string
  speak?: boolean
}) {
  const sport = SPORTS[sportId]
  const windows = useMemo(() => buildWindows(segments, 5), [segments])
  const [idx, setIdx] = useState(-1)
  const [translation, setTranslation] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const cache = useRef<Map<number, string | null>>(new Map())

  useEffect(() => {
    const i = activeSegment(windows, audioTime)
    if (i !== idx) setIdx(i)
  }, [audioTime, windows, idx])

  useEffect(() => {
    cache.current = new Map()
    setTranslation(null)
  }, [sportId])

  useEffect(() => {
    if (idx < 0) return
    const win = windows[idx]
    if (!win) return

    // Larger context: the previous window (~11s of real commentary).
    const contextFor = (i: number) => windows[i - 1]?.text ?? ''
    // A real match event inside this window's time span sets the play type.
    const hintFor = (i: number) => {
      const a = windows[i].start - KICKOFF_OFFSET - 2
      const b = windows[i].end - KICKOFF_OFFSET + 2
      const ev = events.find((e) => e.t >= a && e.t <= b)
      return ev ? EVENT_LABEL[ev.type] : undefined
    }
    const fetchFor = (i: number) =>
      translateCommentary(windows[i].text, sportId, { context: contextFor(i), eventHint: hintFor(i), teams })

    const prefetch = (i: number) => {
      if (i < 0 || i >= windows.length || cache.current.has(i)) return
      cache.current.set(i, null)
      fetchFor(i).then((t) => cache.current.set(i, t))
    }

    // commentate() plays the full line and skips new ones while still speaking,
    // so the voice never cuts itself off, whatever the playback speed.
    const maybeSpeak = (t: string | null) => {
      if (speak && t) voice.commentate(t)
    }

    if (cache.current.has(idx)) {
      const t = cache.current.get(idx) ?? null
      setTranslation(t)
      setBusy(false)
      maybeSpeak(t)
      prefetch(idx + 1)
      return
    }

    let cancelled = false
    setBusy(true)
    setTranslation(null)
    fetchFor(idx).then((t) => {
      cache.current.set(idx, t)
      if (cancelled) return
      setTranslation(t)
      setBusy(false)
      maybeSpeak(t)
      prefetch(idx + 1)
    })
    return () => {
      cancelled = true
    }
  }, [idx, windows, sportId, speak, events, teams])

  const line = idx >= 0 ? windows[idx]?.text : null

  return (
    <div className="card rounded-3xl p-4">
      <div className="mb-2 flex items-center gap-2">
        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0a1633]/55">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff2d78] opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#ff2d78]" />
          </span>
          Live commentary
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={idx}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="text-[14px] leading-relaxed text-[#0a1633]/70"
        >
          {line ?? 'Press play on the broadcast to follow the live call.'}
        </motion.p>
      </AnimatePresence>

      {(busy || translation) && (
        <div className="mt-3 flex items-start gap-2 rounded-2xl border border-[#0b5fff]/20 bg-[#0b5fff]/5 px-3 py-2.5">
          <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg text-white" style={{ background: sport.accent }}>
            <SportIcon id={sport.id} size={13} />
          </span>
          {busy ? (
            <div className="flex-1 space-y-1.5 py-1">
              <div className="shimmer h-3 w-full rounded" />
              <div className="shimmer h-3 w-2/3 rounded" />
            </div>
          ) : (
            <p className="text-[15px] font-semibold leading-relaxed text-[#0a1633]">{translation}</p>
          )}
        </div>
      )}
    </div>
  )
}

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Match, MatchEvent } from '../data/types'

export interface ReplayState {
  /** virtual match clock, in seconds */
  t: number
  playing: boolean
  /** events whose time has passed, oldest first */
  emitted: MatchEvent[]
  latest: MatchEvent | null
  /** 0..1 progress through the match */
  progress: number
  /** match-minutes advanced per real second */
  speed: number
}

const SPEED_KEYS = [0.8, 1.6, 3.2] as const

export function useReplay(match: Match) {
  const events = match.events
  const totalT = events[events.length - 1].t

  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<number>(0.8)
  const [emittedCount, setEmittedCount] = useState(0)

  const raf = useRef<number | null>(null)
  const last = useRef<number | null>(null)
  const tRef = useRef(0)

  useEffect(() => {
    tRef.current = t
  }, [t])

  const tick = useCallback(
    (now: number) => {
      if (last.current == null) last.current = now
      const dt = (now - last.current) / 1000
      last.current = now
      // speed is match-minutes per real second -> match-seconds added
      let next = tRef.current + dt * speed * 60
      if (next >= totalT) next = totalT
      tRef.current = next
      setT(next)
      if (next >= totalT) {
        setPlaying(false)
        return
      }
      raf.current = requestAnimationFrame(tick)
    },
    [speed, totalT],
  )

  useEffect(() => {
    if (playing) {
      last.current = null
      raf.current = requestAnimationFrame(tick)
    }
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current)
      raf.current = null
    }
  }, [playing, tick])

  // derive emitted events
  const emitted = events.filter((e) => e.t <= t)
  useEffect(() => {
    setEmittedCount(emitted.length)
  }, [emitted.length])

  const play = useCallback(() => setPlaying(true), [])
  const pause = useCallback(() => setPlaying(false), [])
  const toggle = useCallback(() => setPlaying((p) => !p), [])

  const restart = useCallback(() => {
    setPlaying(false)
    tRef.current = 0
    setT(0)
  }, [])

  const cycleSpeed = useCallback(() => {
    setSpeed((s) => {
      const i = SPEED_KEYS.indexOf(s as (typeof SPEED_KEYS)[number])
      return SPEED_KEYS[(i + 1) % SPEED_KEYS.length]
    })
  }, [])

  /** Jump the clock so a given event has just fired (live-skip). */
  const seekToEvent = useCallback((e: MatchEvent) => {
    setPlaying(false)
    tRef.current = e.t
    setT(e.t)
  }, [])

  /** Jump to just before the final whistle, "go live". */
  const jumpToLive = useCallback(() => {
    const target = events[events.length - 1].t - 1
    tRef.current = target
    setT(target)
    setPlaying(true)
  }, [events])

  const state: ReplayState = {
    t,
    playing,
    emitted,
    latest: emitted.length ? emitted[emitted.length - 1] : null,
    progress: Math.min(1, t / totalT),
    speed,
  }

  return {
    ...state,
    emittedCount,
    play,
    pause,
    toggle,
    restart,
    cycleSpeed,
    seekToEvent,
    jumpToLive,
  }
}

import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'

// Plays the real FIFA broadcast audio the user provided. This is the match's
// master clock: it reports its time so the whole UI can follow the real call.

export interface AudioApi {
  seekToMinute: (minute: number) => void
  seekToSeconds: (seconds: number) => void
  play: () => void
  pause: () => void
  toggle: () => void
  restart: () => void
  setRate: (rate: number) => void
}

// Seconds into the file where match minute 0 sits. Kickoff is at 1:35.
export const KICKOFF_OFFSET = 95

function fmt(s: number): string {
  if (!isFinite(s)) return '0:00'
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  return `${m}:${sec.toString().padStart(2, '0')}`
}

export function AudioBroadcast({
  src,
  onApi,
  onTime,
  onPlaying,
  onUserPlay,
  muted = false,
}: {
  src: string
  onApi?: (api: AudioApi) => void
  onTime?: (seconds: number) => void
  onPlaying?: (playing: boolean) => void
  onUserPlay?: () => void
  muted?: boolean
}) {
  const ref = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  const [dur, setDur] = useState(0)
  const lastEmit = useRef(0)

  useEffect(() => {
    if (ref.current) ref.current.muted = muted
  }, [muted])

  useEffect(() => {
    if (!onApi) return
    const a = () => ref.current
    onApi({
      seekToSeconds: (s) => {
        if (a()) {
          a()!.currentTime = s
          a()!.play().catch(() => {})
        }
      },
      seekToMinute: (minute) => {
        if (a()) {
          a()!.currentTime = KICKOFF_OFFSET + Math.max(0, minute - 1) * 60
          a()!.play().catch(() => {})
        }
      },
      play: () => a()?.play().catch(() => {}),
      pause: () => a()?.pause(),
      toggle: () => {
        const el = a()
        if (!el) return
        if (el.paused) el.play().catch(() => {})
        else el.pause()
      },
      restart: () => {
        if (a()) {
          a()!.currentTime = 0
          a()!.play().catch(() => {})
        }
      },
      setRate: (r) => {
        if (a()) a()!.playbackRate = r
      },
    })
  }, [onApi])

  const toggle = () => {
    onUserPlay?.() // unlock TTS audio within this gesture
    const el = ref.current
    if (!el) return
    if (el.paused) el.play().catch(() => {})
    else el.pause()
  }

  const scrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = ref.current
    if (!el) return
    el.currentTime = (Number(e.target.value) / 1000) * (dur || 1)
  }

  return (
    <div className="card flex items-center gap-3 rounded-2xl p-3">
      <audio
        ref={ref}
        src={src}
        preload="metadata"
        onPlay={() => {
          setPlaying(true)
          onPlaying?.(true)
        }}
        onPause={() => {
          setPlaying(false)
          onPlaying?.(false)
        }}
        onTimeUpdate={(e) => {
          const ct = e.currentTarget.currentTime
          setT(ct)
          // Throttle upstream updates so the master clock does not thrash the UI.
          if (Math.abs(ct - lastEmit.current) >= 0.4) {
            lastEmit.current = ct
            onTime?.(ct)
          }
        }}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
      />
      <button
        onClick={toggle}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#0b5fff] text-white transition hover:bg-[#0a54e6]"
        aria-label={playing ? 'Pause broadcast' : 'Play broadcast'}
      >
        <Icon name={playing ? 'pause' : 'play'} size={20} />
      </button>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0a1633]/55">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff2d78] opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#ff2d78]" />
            </span>
            FIFA broadcast audio
          </span>
          <span className="text-[11px] tabular-nums text-[#0a1633]/45">
            {fmt(t)} / {fmt(dur)}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={1000}
          value={dur ? Math.round((t / dur) * 1000) : 0}
          onChange={scrub}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#0a1633]/12 accent-[#0b5fff]"
        />
      </div>
    </div>
  )
}

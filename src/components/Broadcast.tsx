import { useEffect, useRef } from 'react'

// Embeds an official YouTube broadcast via the IFrame Player API and exposes a
// small control surface so the rest of the app can seek it to a match minute.

export interface BroadcastApi {
  seekToMinute: (minute: number) => void
  play: () => void
  pause: () => void
}

declare global {
  interface Window {
    YT?: { Player: new (el: HTMLElement, opts: unknown) => YTPlayer }
    onYouTubeIframeAPIReady?: () => void
  }
}
interface YTPlayer {
  seekTo: (seconds: number, allowSeekAhead: boolean) => void
  playVideo: () => void
  pauseVideo: () => void
}

let apiPromise: Promise<void> | null = null
function loadApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve()
  if (apiPromise) return apiPromise
  apiPromise = new Promise<void>((resolve) => {
    const prev = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      prev?.()
      resolve()
    }
    const tag = document.createElement('script')
    tag.src = 'https://www.youtube.com/iframe_api'
    document.head.appendChild(tag)
  })
  return apiPromise
}

// Seconds into the video where the match kickoff (0') sits.
const KICKOFF_OFFSET = 0

export function Broadcast({ videoId, onApi }: { videoId: string; onApi?: (api: BroadcastApi) => void }) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const playerRef = useRef<YTPlayer | null>(null)

  useEffect(() => {
    let cancelled = false
    loadApi().then(() => {
      if (cancelled || !hostRef.current || !window.YT) return
      playerRef.current = new window.YT.Player(hostRef.current, {
        videoId,
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
        events: {
          onReady: () => {
            if (!onApi) return
            onApi({
              seekToMinute: (minute: number) => {
                const sec = KICKOFF_OFFSET + Math.max(0, minute - 1) * 60
                playerRef.current?.seekTo(sec, true)
                playerRef.current?.playVideo()
              },
              play: () => playerRef.current?.playVideo(),
              pause: () => playerRef.current?.pauseVideo(),
            })
          },
        },
      })
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId])

  return (
    <div className="card overflow-hidden rounded-3xl p-1.5">
      <div className="aspect-video w-full overflow-hidden rounded-[20px] bg-black">
        <div ref={hostRef} className="h-full w-full" />
      </div>
    </div>
  )
}

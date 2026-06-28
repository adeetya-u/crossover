import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SPORTS, type SportId } from '../data/sports'
import type { MatchEvent } from '../data/types'
import { useMatchSource } from '../lib/matchSource'
import { askQuestion, whoToRootFor } from '../lib/translate'
import { voice } from '../lib/voice'
import { Pitch } from './Pitch'
import { SportField } from './SportField'
import { EventFeed } from './EventFeed'
import { AskBar } from './AskBar'
import { Scoreboard } from './Scoreboard'
import { AudioBroadcast, type AudioApi, KICKOFF_OFFSET } from './AudioBroadcast'
import { CommentaryTicker } from './CommentaryTicker'
import { loadTranscript, type Segment } from '../lib/transcript'
import { Icon, type IconName } from './Icon'
import { SportIcon } from './SportIcon'

// Local dev serves the file from public/; production points at InsForge Storage
// (set VITE_BROADCAST_URL) so the 27 MB audio stays out of the deploy bundle.
const BROADCAST_SRC = (import.meta.env.VITE_BROADCAST_URL as string) || '/match.mp3'

function parseMinute(m: string): number {
  const s = m.replace("'", '')
  if (s.includes('+')) {
    const [a, b] = s.split('+')
    return (Number(a) || 0) + (Number(b) || 0)
  }
  return Number(s) || 0
}

const MScoreboard = memo(Scoreboard)
const MSportField = memo(SportField)
const MEventFeed = memo(EventFeed)

function CtrlButton({ icon, onClick, label, tone = 'default' }: { icon: IconName; onClick: () => void; label: string; tone?: 'default' | 'live' }) {
  const cls =
    tone === 'live'
      ? 'bg-[#ff2d78]/12 text-[#ff2d78] hover:bg-[#ff2d78]/20'
      : 'bg-white text-[#0a1633] ring-1 ring-[#0a1633]/10 hover:ring-[#0a1633]/25'
  return (
    <button onClick={onClick} title={label} aria-label={label} className={`grid h-10 w-10 place-items-center rounded-xl transition ${cls}`}>
      <Icon name={icon} size={18} />
    </button>
  )
}

export function LivePage({ sportId }: { sportId: SportId }) {
  const { match } = useMatchSource('real')
  const sport = SPORTS[sportId]
  const events = match.events
  const totalT = events.length ? events[events.length - 1].t : 1

  const [segments, setSegments] = useState<Segment[]>([])
  const [audioTime, setAudioTime] = useState(0)
  const [rate, setRate] = useState(1)
  const [voiceMode, setVoiceMode] = useState<'real' | 'ai'>('ai')

  const [answer, setAnswer] = useState<string | null>(null)
  const [asking, setAsking] = useState(false)
  const [micActive, setMicActive] = useState(false)
  const [transcript, setTranscript] = useState<string | null>(null)

  const broadcastApi = useRef<AudioApi | null>(null)

  useEffect(() => {
    loadTranscript().then(setSegments)
  }, [])

  // Voice session listeners (for ask-by-voice).
  useEffect(() => {
    voice.setSport(sport.name)
    voice.setListeners({
      onSessionChange: setMicActive,
      onSpeakingChange: () => {},
      onUserTranscript: (t, final) => {
        setTranscript(t)
        if (final) setAsking(true)
      },
      onAssistantMessage: (t) => {
        setAsking(false)
        setAnswer(t)
      },
      onError: (m) => console.warn('[voice]', m),
    })
    return () => {
      voice.shutUp()
      voice.setAmbience(false)
    }
  }, [sport.name])

  // The FIFA audio is the master clock. Everything below derives from it.
  const matchSeconds = Math.max(0, audioTime - KICKOFF_OFFSET)
  const secWhole = Math.floor(matchSeconds)

  const currentIdx = useMemo(() => {
    let i = -1
    for (let k = 0; k < events.length; k++) {
      if (events[k].t <= matchSeconds) i = k
      else break
    }
    return i
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, secWhole])

  const current = currentIdx >= 0 ? events[currentIdx] : null
  const emitted = useMemo(() => (currentIdx >= 0 ? events.slice(0, currentIdx + 1) : []), [events, currentIdx])

  // Live player movement from the dense StatsBomb 360 position track.
  const track = match.positions ?? []
  const positions = useMemo(() => {
    let i = -1
    for (let k = 0; k < track.length; k++) {
      if (track[k].t <= matchSeconds) i = k
      else break
    }
    return i >= 0 ? track[i].players : undefined
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track, secWhole])

  const progress = Math.min(1, matchSeconds / totalT)
  const aiMode = voiceMode === 'ai'

  const cycleSpeed = useCallback(() => {
    setRate((r) => {
      const opts = [1, 2, 4, 8]
      const next = opts[(opts.indexOf(r) + 1) % opts.length] ?? 1
      broadcastApi.current?.setRate(next)
      return next
    })
  }, [])

  // AI mode mutes the real audio; run a touch faster than realtime, but slow
  // enough that the commentator finishes each line before the next moment.
  useEffect(() => {
    const r = voiceMode === 'ai' ? 2 : 1
    setRate(r)
    broadcastApi.current?.setRate(r)
  }, [voiceMode])

  const handleSelect = useCallback((e: MatchEvent) => {
    voice.unlock()
    broadcastApi.current?.seekToMinute(parseMinute(e.minute))
  }, [])

  const handleAsk = useCallback(
    async (q: string) => {
      setAsking(true)
      setAnswer(null)
      const res = await askQuestion(q, sportId, emitted.slice(-6))
      setAnswer(res.text)
      setAsking(false)
      if (micActive) voice.speak(res.text, true)
    },
    [sportId, emitted, micActive],
  )

  const handleRootFor = useCallback(async () => {
    setAsking(true)
    setAnswer(null)
    const ref = current ?? events[0]
    const res = await whoToRootFor(sportId, match, ref)
    setAnswer(res.text)
    setAsking(false)
    if (micActive) voice.speak(res.text, true)
  }, [sportId, current, match, events, micActive])

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10">
      {/* control bar */}
      <div className="sticky top-0 z-30 -mx-4 mb-4 px-4 py-3">
        <div className="glass flex flex-wrap items-center justify-between gap-3 rounded-2xl px-3 py-2.5">
          <MScoreboard match={match} t={secWhole} latest={current} />
          <div className="flex items-center gap-2">
            <VoiceModeToggle
              mode={voiceMode}
              setMode={(m) => {
                voice.unlock()
                voice.setAmbience(m === 'ai')
                setVoiceMode(m)
              }}
              sport={sport.name}
            />
            <button
              onClick={cycleSpeed}
              className="h-10 rounded-xl bg-white px-3 text-sm font-bold text-[#0a1633] ring-1 ring-[#0a1633]/10 hover:ring-[#0a1633]/25"
              title="Speed"
            >
              {rate}x
            </button>
            <CtrlButton icon="forward" onClick={() => broadcastApi.current?.seekToSeconds(KICKOFF_OFFSET + totalT - 20)} label="Skip to the finish" tone="live" />
            <CtrlButton icon={micActive ? 'micOff' : 'mic'} onClick={() => voice.toggleSession()} label="Ask by voice" />
          </div>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0a1633]/10">
          <div className="h-full rounded-full bg-gradient-to-r from-[#0b5fff] via-[#ff2d78] to-[#00c389] transition-all" style={{ width: `${progress * 100}%` }} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_330px]">
        <div className="space-y-4">
          <div>
            <AudioBroadcast
              src={BROADCAST_SRC}
              muted={aiMode}
              onApi={(api) => (broadcastApi.current = api)}
              onTime={setAudioTime}
              onPlaying={(playing) => voice.setAmbience(playing && aiMode)}
              onUserPlay={() => {
                voice.unlock()
                voice.setAmbience(aiMode)
              }}
            />
            <p className="mt-1.5 px-1 text-[11px] text-[#0a1633]/45">
              {aiMode
                ? `Real audio muted. The AI is calling the game in ${sport.name.toLowerCase()}.`
                : 'Real FIFA commentary. Click any moment in the timeline to jump there.'}
            </p>
          </div>

          <CommentaryTicker
            segments={segments}
            audioTime={audioTime}
            sportId={sportId}
            events={events}
            teams={`${match.home.name} and ${match.away.name}`}
            speak={aiMode}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <SectionLabel icon="soccer" text="The match" />
              <Pitch match={match} event={current} positions={positions} />
            </div>
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 px-1">
                <SportIcon id={sport.id} size={14} tone="dark" className="opacity-60" />
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#0a1633]/45">Your {sport.surface}</span>
              </div>
              <MSportField sport={sport} event={current} positions={positions} />
            </div>
          </div>

          <AskBar
            onAsk={handleAsk}
            onRootFor={handleRootFor}
            onMic={() => voice.toggleSession()}
            micActive={micActive}
            micAvailable={voice.vapiAvailable}
            answer={answer}
            asking={asking}
            transcript={transcript}
          />
        </div>

        <div className="lg:sticky lg:top-[120px] lg:h-[calc(100vh-140px)]">
          <div className="card h-full rounded-3xl p-3">
            <MEventFeed match={match} events={emitted} current={current} onSelect={handleSelect} />
          </div>
        </div>
      </div>
    </div>
  )
}

function SectionLabel({ icon, text }: { icon: IconName; text: string }) {
  return (
    <div className="mb-1.5 flex items-center gap-1.5 px-1">
      <Icon name={icon} size={14} className="text-[#0a1633]/50" />
      <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#0a1633]/45">{text}</span>
    </div>
  )
}

function VoiceModeToggle({ mode, setMode, sport }: { mode: 'real' | 'ai'; setMode: (m: 'real' | 'ai') => void; sport: string }) {
  return (
    <div className="flex items-center rounded-xl bg-white p-1 ring-1 ring-[#0a1633]/10">
      <button
        onClick={() => setMode('real')}
        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${mode === 'real' ? 'bg-[#0a1633] text-white' : 'text-[#0a1633]/55 hover:text-[#0a1633]'}`}
      >
        Real audio
      </button>
      <button
        onClick={() => setMode('ai')}
        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${mode === 'ai' ? 'bg-[#0b5fff] text-white' : 'text-[#0a1633]/55 hover:text-[#0a1633]'}`}
      >
        AI {sport.split(' ')[0]}
      </button>
    </div>
  )
}

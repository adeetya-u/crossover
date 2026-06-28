import Vapi from '@vapi-ai/web'
import { FUNCTIONS_BASE, ANON_KEY } from './insforge'

// Crossover voice layer.
// - Co-pilot session (Vapi): a real, human-sounding male commentator voice calls
//   the game and answers spoken questions.
// - If Vapi is unavailable, a tuned browser voice keeps commentary working.

const publicKey = import.meta.env.VITE_VAPI_PUBLIC_KEY as string | undefined

export interface VoiceListeners {
  onSessionChange?: (active: boolean) => void
  onSpeakingChange?: (speaking: boolean) => void
  onUserTranscript?: (text: string, final: boolean) => void
  onAssistantMessage?: (text: string) => void
  onError?: (msg: string) => void
}

const PERSONA = `You are a hyped play-by-play commentator inside "Crossover" with a deep American Southern drawl, calling a live World Cup match for a fan who understands another sport better than soccer.
Speak like a real broadcast commentator: warm, energetic, vivid, present tense, with Southern color. Translate the action into the viewer's sport with quick comparisons.
Keep every spoken answer under 3 sentences. Never use the em dash; use commas or periods. Only speak when addressed; do not ramble on your own.`

// Commentator voice: ElevenLabs fastest model (flash v2.5) with an energetic,
// deep, young American male voice ("Josh"), tuned for a rapid, dynamic, hyped
// esports-style delivery. Swap voiceId for a custom ElevenLabs Voice Design id
// (e.g. the high-energy esports commentator) once one is created in ElevenLabs.
const COMMENTATOR_VOICE = {
  provider: '11labs',
  voiceId: 'TxGEqnHWrfWFTfGW9XjX', // Josh: deep, young American male
  model: 'eleven_flash_v2_5', // fastest ElevenLabs model
  optimizeStreamingLatency: 4,
  speed: 1.15, // rapid pace
  stability: 0.3, // low = more dynamic, expressive pitch swings
  similarityBoost: 0.8,
  style: 0.7, // high = more energetic delivery
  useSpeakerBoost: true,
}

class VoiceController {
  private vapi: Vapi | null = null
  private active = false
  private listeners: VoiceListeners = {}
  private sport = 'basketball'
  private context = ''
  private bestVoice: SpeechSynthesisVoice | null = null

  get vapiAvailable(): boolean {
    return Boolean(publicKey)
  }
  get sessionActive(): boolean {
    return this.active
  }

  setListeners(l: VoiceListeners) {
    this.listeners = l
  }
  setSport(name: string) {
    this.sport = name
  }

  setContext(lines: string[]) {
    this.context = lines.join('\n')
    if (this.active && this.vapi) {
      try {
        this.vapi.send({
          type: 'add-message',
          message: { role: 'system', content: `Latest events (most recent last):\n${this.context}\nViewer sport: ${this.sport}.` },
        } as never)
      } catch {
        /* ignore */
      }
    }
  }

  private ensureVapi(): Vapi | null {
    if (!publicKey) return null
    if (!this.vapi) {
      this.vapi = new Vapi(publicKey)
      this.vapi.on('call-start', () => {
        this.active = true
        this.listeners.onSessionChange?.(true)
      })
      this.vapi.on('call-end', () => {
        this.active = false
        this.listeners.onSessionChange?.(false)
        this.listeners.onSpeakingChange?.(false)
      })
      this.vapi.on('speech-start', () => this.listeners.onSpeakingChange?.(true))
      this.vapi.on('speech-end', () => this.listeners.onSpeakingChange?.(false))
      this.vapi.on('error', (e: unknown) => this.listeners.onError?.(String((e as Error)?.message ?? e)))
      this.vapi.on('message', (m: { type?: string; role?: string; transcript?: string; transcriptType?: string }) => {
        if (m.type === 'transcript' && m.transcript) {
          if (m.role === 'user') this.listeners.onUserTranscript?.(m.transcript, m.transcriptType === 'final')
          else if (m.role === 'assistant' && m.transcriptType === 'final') this.listeners.onAssistantMessage?.(m.transcript)
        }
      })
    }
    return this.vapi
  }

  async startSession(): Promise<boolean> {
    const vapi = this.ensureVapi()
    if (!vapi) return false
    try {
      await vapi.start({
        firstMessage: `We are live. I will call this one in ${this.sport} terms for you.`,
        model: {
          provider: 'openai',
          model: 'gpt-4o-mini',
          messages: [{ role: 'system', content: `${PERSONA}\nViewer sport: ${this.sport}.\n${this.context ? `Latest events:\n${this.context}` : ''}` }],
        },
        // Deep Southern broadcast voice (swap COMMENTATOR_VOICE.voiceId to taste).
        voice: COMMENTATOR_VOICE,
        transcriber: { provider: 'deepgram', model: 'nova-2', language: 'en' },
      } as never)
      return true
    } catch (e) {
      this.listeners.onError?.(String((e as Error)?.message ?? e))
      return false
    }
  }

  stopSession(): void {
    if (this.vapi && this.active) {
      try {
        this.vapi.stop()
      } catch {
        /* ignore */
      }
    }
  }

  async toggleSession(): Promise<void> {
    if (this.active) this.stopSession()
    else await this.startSession()
  }

  /** Speak a line through the ElevenLabs commentator voice; browser voice if it fails. */
  speak(text: string, interrupt = false, rate = 1.05): void {
    if (interrupt) {
      // A question takes priority: drop any queued commentary.
      this.cmtQueue = []
      this.cmtPlaying = false
    }
    this.ttsSpeak(text, interrupt).catch(() => this.browserSpeak(text, interrupt, rate))
  }

  private ttsAudio: HTMLAudioElement | null = null
  private ttsUrl: string | null = null
  private ttsSeq = 0
  private ttsBusy = false // true from fetch start until the line finishes playing

  private initTtsAudio(): HTMLAudioElement {
    if (!this.ttsAudio) {
      this.ttsAudio = new Audio()
      this.ttsAudio.onplay = () => {
        this.duckCrowd(true)
        this.listeners.onSpeakingChange?.(true)
      }
      this.ttsAudio.onended = () => {
        this.ttsBusy = false
        this.duckCrowd(false)
        this.listeners.onSpeakingChange?.(false)
      }
      this.ttsAudio.onpause = () => {
        this.duckCrowd(false)
        this.listeners.onSpeakingChange?.(false)
      }
      this.ttsAudio.onerror = () => {
        this.ttsBusy = false
        this.duckCrowd(false)
        this.listeners.onSpeakingChange?.(false)
      }
    }
    return this.ttsAudio
  }

  get speaking(): boolean {
    return this.cmtPlaying
  }

  // ---- commentary queue: lines play back-to-back, never overlapping ----
  private cmtQueue: string[] = []
  private cmtPlaying = false
  private cmtPrefetch: { text: string; blob: Blob } | null = null

  private async fetchTtsBlob(text: string): Promise<Blob> {
    const res = await fetch(`${FUNCTIONS_BASE}/tts`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ANON_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    })
    if (!res.ok) throw new Error(`tts ${res.status}`)
    return res.blob()
  }

  /** Queue a commentary line. Lines play one after another with no overlap. */
  commentate(text: string): void {
    const t = text.trim()
    if (!t || this.cmtQueue[this.cmtQueue.length - 1] === t) return
    this.cmtQueue.push(t)
    // Keep the queue short so the call stays close to live (drop stale backlog).
    while (this.cmtQueue.length > 2) this.cmtQueue.shift()
    void this.pumpCommentary()
  }

  private async pumpCommentary(): Promise<void> {
    if (this.cmtPlaying) return
    const text = this.cmtQueue.shift()
    if (!text) {
      this.duckCrowd(false) // gap between lines: bring the crowd up
      return
    }
    this.cmtPlaying = true
    this.duckCrowd(true)
    try {
      let blob: Blob
      if (this.cmtPrefetch && this.cmtPrefetch.text === text) {
        blob = this.cmtPrefetch.blob
        this.cmtPrefetch = null
      } else {
        blob = await this.fetchTtsBlob(text)
      }
      // Prefetch the next line's audio while this one plays, so there is no gap.
      const next = this.cmtQueue[0]
      if (next) this.fetchTtsBlob(next).then((b) => (this.cmtPrefetch = { text: next, blob: b })).catch(() => {})
      const a = this.initTtsAudio()
      if (this.ttsUrl) URL.revokeObjectURL(this.ttsUrl)
      this.ttsUrl = URL.createObjectURL(blob)
      a.src = this.ttsUrl
      a.onended = () => {
        this.cmtPlaying = false
        void this.pumpCommentary() // straight into the next queued line
      }
      await a.play()
    } catch {
      this.cmtPlaying = false
      void this.pumpCommentary()
    }
  }

  private crowd: HTMLAudioElement | null = null
  private crowdRamp: number | null = null
  // Real stadium crowd: fuller between lines, ducked while the voice speaks.
  private static CROWD_BASE = 0.2
  private static CROWD_DUCK = 0.07

  /** Mild looping stadium crowd bed under the AI commentary. Call within a gesture. */
  setAmbience(on: boolean): void {
    if (on) {
      if (!this.crowd) {
        this.crowd = new Audio('/crowd.mp3')
        this.crowd.loop = true
        this.crowd.volume = VoiceController.CROWD_BASE
      }
      this.crowd.play().catch(() => {})
    } else if (this.crowd) {
      try {
        this.crowd.pause()
      } catch {
        /* ignore */
      }
    }
  }

  /** Smoothly raise/lower the crowd: lower while the commentator is speaking. */
  private duckCrowd(speaking: boolean): void {
    if (!this.crowd) return
    const target = speaking ? VoiceController.CROWD_DUCK : VoiceController.CROWD_BASE
    if (this.crowdRamp) window.clearInterval(this.crowdRamp)
    this.crowdRamp = window.setInterval(() => {
      if (!this.crowd) return
      const cur = this.crowd.volume
      const d = target - cur
      if (Math.abs(d) < 0.01) {
        this.crowd.volume = target
        if (this.crowdRamp) window.clearInterval(this.crowdRamp)
        this.crowdRamp = null
        return
      }
      this.crowd.volume = Math.max(0, Math.min(1, cur + d * 0.3))
    }, 35)
  }

  /** Call from a real user gesture (a click) so the browser lets us play audio later. */
  unlock(): void {
    try {
      const a = this.initTtsAudio()
      a.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA='
      a.play().then(() => a.pause()).catch(() => {})
    } catch {
      /* ignore */
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.resume()
      } catch {
        /* ignore */
      }
    }
  }

  private async ttsSpeak(text: string, interrupt: boolean): Promise<void> {
    const seq = ++this.ttsSeq
    const res = await fetch(`${FUNCTIONS_BASE}/tts`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ANON_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    })
    if (!res.ok) throw new Error(`tts ${res.status}`)
    const blob = await res.blob()
    // A newer line started while we were fetching; drop this stale one.
    if (seq !== this.ttsSeq && !interrupt) return

    const a = this.initTtsAudio()
    if (interrupt) {
      try {
        a.pause()
      } catch {
        /* ignore */
      }
    }
    if (this.ttsUrl) URL.revokeObjectURL(this.ttsUrl)
    this.ttsUrl = URL.createObjectURL(blob)
    a.src = this.ttsUrl
    await a.play()
  }

  private pickVoice(): SpeechSynthesisVoice | null {
    if (this.bestVoice) return this.bestVoice
    const voices = window.speechSynthesis?.getVoices?.() ?? []
    if (!voices.length) return null
    const prefer = ['Daniel', 'Arthur', 'Aaron', 'Tom', 'Alex', 'Google UK English Male', 'Microsoft Guy', 'Rishi', 'Oliver', 'Fred']
    for (const name of prefer) {
      const v = voices.find((x) => x.name.includes(name))
      if (v) return (this.bestVoice = v)
    }
    const enMale = voices.find((v) => v.lang.startsWith('en') && /male|man|guy/i.test(v.name))
    this.bestVoice = enMale ?? voices.find((v) => v.lang.startsWith('en')) ?? voices[0]
    return this.bestVoice
  }

  private browserSpeak(text: string, interrupt: boolean, rate = 1.05): void {
    if (!('speechSynthesis' in window)) return
    try {
      if (interrupt) window.speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(text)
      const v = this.pickVoice()
      if (v) u.voice = v
      u.rate = rate
      u.pitch = 0.95
      u.onstart = () => this.listeners.onSpeakingChange?.(true)
      u.onend = () => this.listeners.onSpeakingChange?.(false)
      window.speechSynthesis.speak(u)
    } catch {
      /* ignore */
    }
  }

  shutUp(): void {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    this.ttsSeq++
    this.ttsBusy = false
    this.cmtQueue = []
    this.cmtPlaying = false
    this.cmtPrefetch = null
    if (this.ttsAudio) {
      try {
        this.ttsAudio.pause()
      } catch {
        /* ignore */
      }
    }
  }
}

export const voice = new VoiceController()

// Warm the browser voice list early so the first commentary has a good voice.
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    /* triggers getVoices cache */
  }
}

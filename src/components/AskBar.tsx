import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Icon } from './Icon'

const SUGGESTIONS = ['Why did everyone groan?', 'What just happened?', 'Is this a big deal?']

export function AskBar({
  onAsk,
  onRootFor,
  onMic,
  micActive,
  micAvailable,
  answer,
  asking,
  transcript,
}: {
  onAsk: (q: string) => void
  onRootFor: () => void
  onMic: () => void
  micActive: boolean
  micAvailable: boolean
  answer: string | null
  asking: boolean
  transcript: string | null
}) {
  const [q, setQ] = useState('')

  const submit = (text: string) => {
    const value = text.trim()
    if (!value) return
    onAsk(value)
    setQ('')
  }

  return (
    <div className="card rounded-3xl p-3">
      <div className="flex items-center gap-2">
        <form
          className="flex flex-1 items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            submit(q)
          }}
        >
          <div className="flex flex-1 items-center gap-2 rounded-2xl border border-[#0a1633]/12 bg-[#f6f8ff] px-3">
            <Icon name="search" size={16} className="text-[#0a1633]/35" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ask anything, like why did everyone groan"
              className="flex-1 bg-transparent py-2.5 text-sm text-[#0a1633] placeholder:text-[#0a1633]/40 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#0b5fff] text-white transition hover:bg-[#0a54e6]"
            title="Ask"
          >
            <Icon name="send" size={18} />
          </button>
        </form>
        <button
          onClick={onMic}
          disabled={!micAvailable}
          title={micAvailable ? 'Ask by voice' : 'Voice unavailable'}
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl transition ${
            micActive ? 'bg-[#ff2d78] text-white' : 'bg-[#0a1633]/6 text-[#0a1633] hover:bg-[#0a1633]/10'
          } ${!micAvailable ? 'opacity-40' : ''}`}
        >
          <Icon name={micActive ? 'micOff' : 'mic'} size={18} />
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => submit(s)}
            className="rounded-full border border-[#0a1633]/10 bg-white px-2.5 py-1 text-[11px] font-medium text-[#0a1633]/70 hover:border-[#0b5fff] hover:text-[#0b5fff]"
          >
            {s}
          </button>
        ))}
        <button
          onClick={onRootFor}
          className="ml-auto flex items-center gap-1 rounded-full bg-[#7c3aed]/12 px-3 py-1 text-[11px] font-bold text-[#6d28d9] hover:bg-[#7c3aed]/20"
        >
          <Icon name="trophy" size={13} /> Who should I root for
        </button>
      </div>

      <AnimatePresence>
        {micActive && transcript && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-2 flex items-center gap-2 rounded-xl bg-[#f6f8ff] px-3 py-2 text-[12px] italic text-[#0a1633]/55"
          >
            <Icon name="mic" size={13} /> {transcript}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(asking || answer) && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-2 rounded-2xl border border-[#00c389]/25 bg-[#00c389]/8 px-3 py-2.5"
          >
            {asking ? (
              <div className="space-y-2 py-0.5">
                <div className="shimmer h-3 w-full rounded" />
                <div className="shimmer h-3 w-3/4 rounded" />
              </div>
            ) : (
              <p className="text-[13px] leading-relaxed text-[#0a1633]">{answer}</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

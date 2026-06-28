import { motion, AnimatePresence } from 'framer-motion'
import type { Sport } from '../data/sports'
import type { MatchEvent } from '../data/types'
import { EVENT_ICON, EVENT_LABEL, REACTION_COLOR } from '../data/icons'
import { Icon } from './Icon'
import { SportIcon } from './SportIcon'

export function TranslationPanel({
  sport,
  event,
  text,
  loading,
  live,
  speaking,
}: {
  sport: Sport
  event: MatchEvent | null
  text: string
  loading: boolean
  live: boolean
  speaking: boolean
}) {
  return (
    <div className="card rounded-3xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg text-white" style={{ background: sport.accent }}>
            <SportIcon id={sport.id} size={15} />
          </span>
          <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#0a1633]/45">In {sport.name}</h3>
        </div>
        <div className="flex items-center gap-2">
          {speaking && (
            <span className="flex items-center gap-1.5 text-[10px] font-bold text-[#00c389]">
              <Icon name="volumeOn" size={13} /> ON AIR
            </span>
          )}
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              live ? 'bg-[#00c389]/15 text-[#03875f]' : 'bg-[#ffc400]/20 text-[#9a7400]'
            }`}
          >
            {live ? 'Nebius live' : 'Offline mode'}
          </span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {event ? (
          <motion.div key={event.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="mb-2 flex items-center gap-2">
              <span
                className="grid h-6 w-6 place-items-center rounded-md text-white"
                style={{ background: REACTION_COLOR[event.crowd] ?? '#94a3b8' }}
              >
                <Icon name={EVENT_ICON[event.type]} size={13} />
              </span>
              <span className="text-sm font-extrabold text-[#0a1633]">{EVENT_LABEL[event.type]}</span>
              <span className="text-xs text-[#0a1633]/40">{event.minute}</span>
            </div>
            <p className="mb-3 text-[13px] leading-relaxed text-[#0a1633]/65">
              <span className="font-bold text-[#0a1633]">On the pitch. </span>
              {event.detail}
            </p>
            {loading ? (
              <div className="space-y-2">
                <div className="shimmer h-3.5 w-full rounded" />
                <div className="shimmer h-3.5 w-11/12 rounded" />
                <div className="shimmer h-3.5 w-2/3 rounded" />
              </div>
            ) : (
              <p className="text-[15px] font-medium leading-relaxed text-[#0a1633]">{text}</p>
            )}
          </motion.div>
        ) : (
          <motion.p key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-6 text-center text-sm text-[#0a1633]/45">
            Press play. Every moment gets called in {sport.name.toLowerCase()} you already understand.
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

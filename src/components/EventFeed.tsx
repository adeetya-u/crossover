import { motion } from 'framer-motion'
import type { Match, MatchEvent } from '../data/types'
import { EVENT_ICON, EVENT_LABEL, REACTION_COLOR } from '../data/icons'
import { Icon } from './Icon'

export function EventFeed({
  match,
  events,
  current,
  onSelect,
}: {
  match: Match
  events: MatchEvent[]
  current: MatchEvent | null
  onSelect: (e: MatchEvent) => void
}) {
  const ordered = [...events].reverse()
  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex items-center justify-between px-1">
        <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#0a1633]/45">Timeline</h3>
        <span className="text-[10px] font-semibold text-[#0a1633]/35">{events.length}</span>
      </div>
      <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
        {ordered.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#0a1633]/15 p-4 text-center text-xs text-[#0a1633]/45">
            Press play. Moments appear here as they happen.
          </div>
        )}
        {ordered.map((e) => {
          const isCurrent = current?.id === e.id
          const teamColor = e.side === 'home' ? match.home.color : e.side === 'away' ? match.away.color : '#94a3b8'
          return (
            <motion.button
              key={e.id}
              layout
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              onClick={() => onSelect(e)}
              className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition ${
                isCurrent ? 'border-[#0b5fff] bg-[#0b5fff]/5' : 'border-[#0a1633]/8 bg-white hover:border-[#0a1633]/20'
              }`}
            >
              <span className="w-9 shrink-0 text-center text-[11px] font-bold tabular-nums text-[#0a1633]/55">{e.minute}</span>
              <span
                className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-white"
                style={{ background: REACTION_COLOR[e.crowd] ?? '#94a3b8' }}
              >
                <Icon name={EVENT_ICON[e.type]} size={15} />
              </span>
              <span className="h-7 w-1 shrink-0 rounded-full" style={{ background: teamColor }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-bold text-[#0a1633]">{EVENT_LABEL[e.type]}</span>
                <span className="block truncate text-[11px] text-[#0a1633]/50">{e.player ?? match[e.side ?? 'home']?.short}</span>
              </span>
              <span className="shrink-0 text-[11px] font-black tabular-nums text-[#0a1633]/70">
                {e.score[0]}-{e.score[1]}
              </span>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

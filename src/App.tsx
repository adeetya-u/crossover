import { useState } from 'react'
import { SPORTS, type SportId } from './data/sports'
import { MATCH } from './data/match'
import { SportPicker } from './components/SportPicker'
import { LivePage } from './components/LivePage'
import { MarketsPage } from './components/MarketsPage'
import { Icon, type IconName } from './components/Icon'
import { SportIcon } from './components/SportIcon'

type Page = 'live' | 'markets'

export default function App() {
  const [sportId, setSportId] = useState<SportId | null>(null)
  const [page, setPage] = useState<Page>('live')

  if (!sportId) {
    return <SportPicker match={MATCH} onPick={setSportId} />
  }

  const sport = SPORTS[sportId]

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40">
        <div className="glass mx-auto flex max-w-6xl items-center justify-between gap-3 border-b border-white/40 px-4 py-3">
          <div className="text-gradient text-xl font-black tracking-tight">Crossover</div>

          <nav className="flex items-center gap-1 rounded-2xl bg-white p-1 ring-1 ring-[#0a1633]/8">
            <NavTab icon="soccer" label="Live" active={page === 'live'} onClick={() => setPage('live')} />
            <NavTab icon="chart" label="Markets" active={page === 'markets'} onClick={() => setPage('markets')} />
          </nav>

          <button
            onClick={() => setSportId(null)}
            className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 ring-1 ring-[#0a1633]/8 hover:ring-[#0a1633]/20"
            title="Change sport"
          >
            <span className="grid h-6 w-6 place-items-center rounded-lg text-white" style={{ background: sport.accent }}>
              <SportIcon id={sport.id} size={14} />
            </span>
            <span className="hidden text-sm font-bold text-[#0a1633] sm:inline">{sport.name}</span>
          </button>
        </div>
      </header>

      <main className="pt-4">{page === 'live' ? <LivePage sportId={sportId} /> : <MarketsPage sportId={sportId} />}</main>
    </div>
  )
}

function NavTab({ icon, label, active, onClick }: { icon: IconName; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold transition ${
        active ? 'bg-[#0b5fff] text-white' : 'text-[#0a1633]/60 hover:text-[#0a1633]'
      }`}
    >
      <Icon name={icon} size={15} />
      {label}
    </button>
  )
}

import { useState, useEffect } from 'react'
import SearchView from './views/SearchView.jsx'
import SettingsView from './views/SettingsView.jsx'
import SavedPromptsView from './views/SavedPromptsView.jsx'
import { Search, Settings, Bookmark } from 'lucide-react'

export default function App() {
  const [view, setView] = useState('search')
  const [settings, setSettings] = useState(null)
  const [savedCount, setSavedCount] = useState(0)
  const [savedRefresh, setSavedRefresh] = useState(0)

  // Search state lifted here so it survives tab navigation
  const [searchState, setSearchState] = useState({
    keyword: '',
    status: 'idle',
    error: '',
    products: [],
    analysis: '',
    ideas: [],
    tab: 'results',
  })

  useEffect(() => {
    window.api.loadSettings().then(setSettings)
    window.api.loadPrompts().then(p => setSavedCount(p.length))
  }, [])

  const handleSaveSettings = async (s) => {
    await window.api.saveSettings(s)
    setSettings(s)
  }

  const handleIdeaSaved = () => {
    setSavedRefresh(r => r + 1)
    window.api.loadPrompts().then(p => setSavedCount(p.length))
  }

  if (!settings) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: '#64748b' }}>
      Loading…
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <nav style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 20px', height: 52, borderBottom: '1px solid #1e293b',
        background: '#0d1117', flexShrink: 0,
      }}>
        <span style={{ fontWeight: 600, fontSize: 15, color: '#f1f5f9', letterSpacing: '-0.3px' }}>
          Amazon Research
        </span>
        <div style={{ display: 'flex', gap: 4 }}>
          <NavBtn active={view === 'search'} onClick={() => setView('search')} icon={<Search size={15} />} label="Search" />
          <NavBtn active={view === 'saved'} onClick={() => setView('saved')} icon={<Bookmark size={15} />} label={`Saved${savedCount > 0 ? ` (${savedCount})` : ''}`} />
          <NavBtn active={view === 'settings'} onClick={() => setView('settings')} icon={<Settings size={15} />} label="Settings" />
        </div>
      </nav>
      <div style={{ flex: 1, overflow: 'hidden' }}>
        {/* Keep SearchView mounted at all times so state persists — just hide it when not active */}
        <div style={{ display: view === 'search' ? 'flex' : 'none', flexDirection: 'column', height: '100%' }}>
          <SearchView
            settings={settings}
            onIdeaSaved={handleIdeaSaved}
            state={searchState}
            setState={setSearchState}
          />
        </div>
        {view === 'saved' && <SavedPromptsView refreshTrigger={savedRefresh} settings={settings} onSaved={handleIdeaSaved} />}
        {view === 'settings' && <SettingsView settings={settings} onSave={handleSaveSettings} />}
      </div>
    </div>
  )
}

function NavBtn({ active, onClick, icon, label }) {
  return (
    <button onClick={onClick} style={{
      display: 'flex', alignItems: 'center', gap: 6,
      padding: '5px 12px', borderRadius: 6, border: 'none', cursor: 'pointer',
      background: active ? '#1e293b' : 'transparent',
      color: active ? '#f1f5f9' : '#64748b',
      fontSize: 13, fontWeight: 500,
    }}>
      {icon}{label}
    </button>
  )
}

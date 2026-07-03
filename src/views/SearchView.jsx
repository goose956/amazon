import { Search, Sparkles, AlertCircle, LayoutList, Lightbulb, X } from 'lucide-react'
import ResultsTable from '../components/ResultsTable.jsx'
import AnalysisPanel from '../components/AnalysisPanel.jsx'
import IdeasTable from '../components/IdeasTable.jsx'
import SearchSuggestions from '../components/SearchSuggestions.jsx'

export default function SearchView({ settings, onIdeaSaved, state, setState }) {
  const { keyword, status, error, products, analysis, ideas, tab } = state
  const set = (updates) => setState(s => ({ ...s, ...updates }))

  const missingKeys = !settings.zyteKey || !settings.anthropicKey
  const isRunning = status === 'searching' || status === 'analysing'

  const handleSearch = async () => {
    if (!keyword.trim() || isRunning) return
    if (!settings.zyteKey) { set({ error: 'Add your Zyte API key in Settings first.' }); return }

    set({ error: '', products: [], analysis: '', ideas: [], tab: 'results', status: 'searching' })

    try {
      const results = await window.api.search({
        keyword: keyword.trim(),
        marketplace: settings.marketplace,
        zyteKey: settings.zyteKey,
      })

      if (!results || results.length === 0) {
        set({ status: 'error', error: 'No products found. Try a different keyword.' })
        return
      }

      set({ products: results })

      if (settings.anthropicKey) {
        set({ status: 'analysing' })
        const response = await window.api.analyse({
          products: results,
          keyword: keyword.trim(),
          productTypes: settings.productTypes,
          anthropicKey: settings.anthropicKey,
        })
        set({
          analysis: response.analysis || '',
          ideas: response.ideas || [],
          tab: response.ideas?.length > 0 ? 'ideas' : 'results',
        })
      }

      set({ status: 'done' })
    } catch (e) {
      set({ status: 'error', error: e.message || 'Something went wrong.' })
    }
  }

  const handleClear = () => setState({
    keyword: '', status: 'idle', error: '',
    products: [], analysis: '', ideas: [], tab: 'results',
  })

  const sorted = [...products].sort((a, b) => (b.reviewsCount || 0) - (a.reviewsCount || 0))
  const hasResults = sorted.length > 0 || ideas.length > 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Search bar */}
      <div style={{
        padding: '16px 20px', borderBottom: '1px solid #1e293b',
        background: '#0d1117', flexShrink: 0,
      }}>
        <div style={{ display: 'flex', gap: 10, maxWidth: 720 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={15} style={{
              position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
              color: '#475569', pointerEvents: 'none',
            }} />
            <input
              value={keyword}
              onChange={e => set({ keyword: e.target.value })}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder="e.g. golf mug, cat t-shirt, funny dad hat…"
              disabled={isRunning}
              style={{
                width: '100%', padding: '9px 12px 9px 36px',
                borderRadius: 8, border: '1px solid #1e293b',
                background: '#0a0a0f', color: '#e2e8f0',
                fontSize: 14, outline: 'none',
              }}
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={!keyword.trim() || isRunning}
            style={{
              padding: '9px 20px', borderRadius: 8, border: 'none',
              background: isRunning ? '#1e3a5f' : '#2563eb',
              color: '#fff', fontSize: 14, fontWeight: 600,
              cursor: isRunning ? 'not-allowed' : 'pointer',
              opacity: !keyword.trim() ? 0.5 : 1, whiteSpace: 'nowrap',
            }}
          >
            {status === 'searching' ? 'Scanning Amazon…' : status === 'analysing' ? 'Analysing…' : 'Search'}
          </button>
          {hasResults && !isRunning && (
            <button
              onClick={handleClear}
              title="Clear results"
              style={{
                padding: '9px 12px', borderRadius: 8,
                border: '1px solid #1e293b', background: 'transparent',
                color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5,
                fontSize: 13, whiteSpace: 'nowrap',
              }}
            >
              <X size={14} /> Clear
            </button>
          )}
        </div>

        {missingKeys && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, color: '#f59e0b', fontSize: 12 }}>
            <AlertCircle size={13} />
            Zyte or Anthropic API key missing — go to Settings before searching.
          </div>
        )}
      </div>

      {/* Suggestions */}
      <SearchSuggestions
        onSelect={kw => { set({ keyword: kw }); }}
        settings={settings}
        productType={settings.productTypes?.[0] || 'mugs'}
      />

      {/* Tabs */}
      {hasResults && (
        <div style={{
          display: 'flex', gap: 2, padding: '0 20px',
          borderBottom: '1px solid #1e293b', background: '#0d1117', flexShrink: 0,
        }}>
          <Tab active={tab === 'results'} onClick={() => set({ tab: 'results' })} icon={<LayoutList size={13} />}
            label={`Results (${sorted.length})`} />
          <Tab active={tab === 'ideas'} onClick={() => set({ tab: 'ideas' })} icon={<Lightbulb size={13} />}
            label={`Ideas (${ideas.length})`} />
          {analysis && (
            <Tab active={tab === 'analysis'} onClick={() => set({ tab: 'analysis' })} icon={<Sparkles size={13} />}
              label="Analysis" />
          )}
        </div>
      )}

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
        {status === 'idle' && (
          <div style={{ textAlign: 'center', color: '#334155', paddingTop: 80 }}>
            <Search size={40} style={{ margin: '0 auto 16px', display: 'block', opacity: 0.3 }} />
            <p style={{ fontSize: 15 }}>Enter a product keyword to get started</p>
            <p style={{ fontSize: 13, marginTop: 6, color: '#1e293b' }}>e.g. "funny golf mug", "cat phone case", "dad hat"</p>
          </div>
        )}

        {error && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '12px 16px', borderRadius: 8,
            background: '#450a0a', border: '1px solid #7f1d1d',
            color: '#fca5a5', marginBottom: 16, fontSize: 13,
          }}>
            <AlertCircle size={15} />{error}
          </div>
        )}

        {tab === 'results' && sorted.length > 0 && (
          <div>
            <div style={{ marginBottom: 12, color: '#475569', fontSize: 13 }}>
              {sorted.length} products — sorted by review count
            </div>
            <ResultsTable products={sorted} />
          </div>
        )}

        {tab === 'ideas' && (
          <IdeasTable ideas={ideas} keyword={keyword} onSaved={onIdeaSaved} />
        )}

        {tab === 'analysis' && analysis && (
          <AnalysisPanel text={analysis} />
        )}
      </div>
    </div>
  )
}

function Tab({ active, onClick, icon, label }) {
  return (
    <button onClick={onClick} style={{
      display: 'flex', alignItems: 'center', gap: 5,
      padding: '10px 14px', border: 'none', cursor: 'pointer',
      background: 'transparent', fontSize: 13, fontWeight: 500,
      color: active ? '#f1f5f9' : '#475569',
      borderBottom: active ? '2px solid #3b82f6' : '2px solid transparent',
      marginBottom: -1,
    }}>
      {icon}{label}
    </button>
  )
}

import { useState } from 'react'
import { Sparkles, ChevronDown, ChevronUp } from 'lucide-react'

const SUGGESTIONS = {
  'Relationships': [
    'mug for mum', 'mug for dad', 'mug for boyfriend', 'mug for girlfriend',
    'mug for wife', 'mug for husband', 'mug for grandma', 'mug for grandad',
    'mug for sister', 'mug for brother', 'mug for best friend', 'new mum mug',
  ],
  'Professions': [
    'nurse mug', 'teacher mug', 'doctor mug', 'engineer mug',
    'firefighter mug', 'police mug', 'chef mug', 'accountant mug',
    'lawyer mug', 'vet mug', 'paramedic mug', 'midwife mug',
  ],
  'Hobbies': [
    'funny golf mug', 'fishing mug', 'gardening mug', 'cycling mug',
    'running mug', 'yoga mug', 'hiking mug', 'gaming mug',
    'knitting mug', 'baking mug', 'football mug', 'gym mug',
  ],
  'Pets': [
    'funny cat mug', 'funny dog mug', 'cat mum mug', 'dog dad mug',
    'labrador mug', 'cockapoo mug', 'pug mug', 'golden retriever mug',
    'cat lover mug', 'dog lover mug', 'rabbit owner mug', 'horse lover mug',
  ],
  'Occasions': [
    'christmas mug', 'birthday mug', 'mothers day mug', 'fathers day mug',
    'valentines day mug', 'retirement mug', 'leaving gift mug', 'new job mug',
    'wedding mug', 'anniversary mug', 'graduation mug', 'new home mug',
  ],
  'Funny / Sarcastic': [
    'funny monday mug', 'introvert mug', 'coffee addict mug', 'sarcastic mug',
    'wine oclock mug', 'but first coffee mug', 'adulting mug', 'anxious mug',
    'procrastinator mug', 'overthinking mug', 'grumpy morning mug', 'tired mum mug',
  ],
}

const CATEGORIES = Object.keys(SUGGESTIONS)

export default function SearchSuggestions({ onSelect, settings, productType = 'mugs' }) {
  const [activeCategory, setActiveCategory] = useState('Relationships')
  const [expanded, setExpanded] = useState(true)
  const [aiChips, setAiChips] = useState({}) // category -> string[]
  const [loading, setLoading] = useState(null) // category name or null

  const chips = [
    ...(SUGGESTIONS[activeCategory] || []),
    ...(aiChips[activeCategory] || []),
  ]

  const handleExpand = async () => {
    if (loading || !settings?.anthropicKey) return
    setLoading(activeCategory)
    try {
      const results = await window.api.expandSuggestions({
        category: activeCategory,
        productType,
        anthropicKey: settings.anthropicKey,
      })
      setAiChips(prev => ({
        ...prev,
        [activeCategory]: results,
      }))
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(null)
    }
  }

  return (
    <div style={{
      borderBottom: '1px solid #1e293b',
      background: '#070b12',
      flexShrink: 0,
    }}>
      {/* Header toggle */}
      <button
        onClick={() => setExpanded(e => !e)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '7px 20px', background: 'none', border: 'none', cursor: 'pointer',
          color: '#334155', fontSize: 12,
        }}
      >
        <span>Search suggestions</span>
        {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
      </button>

      {expanded && (
        <div style={{ padding: '0 20px 12px' }}>
          {/* Category tabs */}
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 10 }}>
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                style={{
                  padding: '4px 10px', borderRadius: 20, fontSize: 12, cursor: 'pointer', border: 'none',
                  background: activeCategory === cat ? '#1e3a5f' : '#0d1117',
                  color: activeCategory === cat ? '#60a5fa' : '#475569',
                  outline: activeCategory === cat ? '1px solid #1e3a5f' : '1px solid #1e293b',
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Keyword chips */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            {chips.map(chip => (
              <button
                key={chip}
                onClick={() => onSelect(chip)}
                style={{
                  padding: '4px 10px', borderRadius: 6, fontSize: 12, cursor: 'pointer',
                  background: '#0d1117', border: '1px solid #1e293b', color: '#94a3b8',
                  transition: 'all 0.1s',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = '#1e293b'
                  e.currentTarget.style.color = '#e2e8f0'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = '#0d1117'
                  e.currentTarget.style.color = '#94a3b8'
                }}
              >
                {chip}
              </button>
            ))}

            {/* AI expand button */}
            {settings?.anthropicKey && (
              <button
                onClick={handleExpand}
                disabled={!!loading}
                title={`AI-generate more ${activeCategory} suggestions`}
                style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  padding: '4px 10px', borderRadius: 6, fontSize: 12, cursor: loading ? 'not-allowed' : 'pointer',
                  background: 'transparent', border: '1px dashed #1e3a5f', color: loading ? '#334155' : '#3b82f6',
                  opacity: loading ? 0.6 : 1,
                }}
              >
                <Sparkles size={11} />
                {loading === activeCategory ? 'Generating…' : 'More ideas'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

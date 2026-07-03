import { useState, useEffect } from 'react'
import { Trash2, Copy, Check, BookmarkCheck, Send, UserRound } from 'lucide-react'

export default function SavedPromptsView({ refreshTrigger, settings, onSaved }) {
  const [prompts, setPrompts] = useState([])
  const [sendStatus, setSendStatus] = useState(null) // null | 'sending' | { sent: n } | { error: str }

  const load = () => window.api.loadPrompts().then(setPrompts)

  useEffect(() => { load() }, [refreshTrigger])

  const handleDelete = async (id) => {
    await window.api.deletePrompt(id)
    load()
    onSaved?.() // re-syncs the nav badge count
  }

  const sendToMockup = async (ideas) => {
    setSendStatus('sending')
    try {
      const result = await window.api.sendToMockup(ideas)
      setSendStatus({ sent: result.sent })
      setTimeout(() => setSendStatus(null), 2500)
    } catch (e) {
      setSendStatus({ error: e.message })
      setTimeout(() => setSendStatus(null), 3000)
    }
  }

  if (prompts.length === 0) return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 10, color: '#334155' }}>
      <BookmarkCheck size={36} style={{ opacity: 0.3 }} />
      <p style={{ fontSize: 15 }}>No saved ideas yet</p>
      <p style={{ fontSize: 13, color: '#1e293b' }}>Click the bookmark icon on any idea to save it here</p>
    </div>
  )

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: 20 }}>
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <span style={{ color: '#475569', fontSize: 13 }}>
          {prompts.length} saved idea{prompts.length !== 1 ? 's' : ''}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {sendStatus && (
            <span style={{ fontSize: 12, color: sendStatus === 'sending' ? '#94a3b8' : sendStatus.error ? '#f87171' : '#4ade80' }}>
              {sendStatus === 'sending' ? 'Sending…' : sendStatus.error ? `Error: ${sendStatus.error}` : `${sendStatus.sent} sent to Mockup Tool`}
            </span>
          )}
          <button
            onClick={() => sendToMockup(prompts)}
            disabled={sendStatus === 'sending'}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 14px', borderRadius: 7,
              border: '1px solid #1e3a5f', background: '#0f2540',
              color: '#60a5fa', fontSize: 13, cursor: 'pointer',
              opacity: sendStatus === 'sending' ? 0.5 : 1,
            }}
          >
            <Send size={13} />
            Send all to Mockup Tool
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {prompts.map(p => (
          <SavedCard
            key={p.id}
            prompt={p}
            onDelete={() => handleDelete(p.id)}
            onSend={() => sendToMockup([p])}
            settings={settings}
            onSaved={onSaved}
            onReload={load}
          />
        ))}
      </div>
    </div>
  )
}

function SavedCard({ prompt, onDelete, onSend, settings, onSaved, onReload }) {
  const [sent, setSent] = useState(false)
  const [personalising, setPersonalising] = useState(false)
  const [personaliseStatus, setPersonaliseStatus] = useState(null)

  const handleSend = () => {
    onSend()
    setSent(true)
    setTimeout(() => setSent(false), 2000)
  }

  const handlePersonalise = async () => {
    if (!settings?.anthropicKey) return
    setPersonalising(true)
    setPersonaliseStatus(null)
    try {
      const variants = await window.api.personalisePrompt({
        idea: prompt,
        anthropicKey: settings.anthropicKey,
      })
      for (const v of variants) {
        await window.api.savePrompt({
          ...prompt,
          concept: `${prompt.concept} — personalised for ${v.name}`,
          designPrompt: v.designPrompt,
          styleGuide: `${prompt.styleGuide || ''}\nPersonalisation: ${v.personalisationNote}`.trim(),
          keyword: prompt.keyword,
          productType: prompt.productType,
          isPersonalised: true,
          personalisedName: v.name,
        })
      }
      const name = variants[0]?.name || 'variant'
      setPersonaliseStatus(`Saved as ${name}`)
      onSaved?.()
      onReload?.()
      setTimeout(() => setPersonaliseStatus(null), 3000)
    } catch (e) {
      setPersonaliseStatus(`Error: ${e.message}`)
      setTimeout(() => setPersonaliseStatus(null), 3000)
    } finally {
      setPersonalising(false)
    }
  }

  const date = new Date(prompt.savedAt).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  })

  return (
    <div style={{
      borderRadius: 8, border: '1px solid #1e293b', background: '#0d1117', overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '10px 16px', borderBottom: '1px solid #1e293b', background: '#070b12',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{
            padding: '2px 9px', borderRadius: 12,
            background: '#1e293b', color: '#94a3b8', fontSize: 12,
          }}>
            {prompt.productType}
          </span>
          {prompt.keyword && (
            <span style={{ fontSize: 12, color: '#334155' }}>from "{prompt.keyword}"</span>
          )}
          <span style={{ fontSize: 11, color: '#1e293b' }}>{date}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {prompt.priceRange && (
            <span style={{ fontSize: 13, fontWeight: 600, color: '#4ade80', marginRight: 8 }}>
              {prompt.priceRange}
            </span>
          )}
          {personaliseStatus && (
            <span style={{ fontSize: 11, color: personaliseStatus.startsWith('Error') ? '#f87171' : '#4ade80', marginRight: 4 }}>
              {personaliseStatus}
            </span>
          )}
          {!prompt.isPersonalised && settings?.anthropicKey && (
            <button
              onClick={handlePersonalise}
              disabled={personalising}
              title="Generate personalised variants (James & Emma)"
              style={{
                background: 'none', border: 'none', cursor: personalising ? 'not-allowed' : 'pointer',
                color: personalising ? '#334155' : '#a78bfa', padding: 4, display: 'flex', alignItems: 'center', gap: 3,
                fontSize: 11, opacity: personalising ? 0.5 : 1,
              }}
            >
              <UserRound size={13} />
              {personalising ? 'Generating…' : 'Personalise'}
            </button>
          )}
          {prompt.isPersonalised && (
            <span style={{ fontSize: 11, color: '#a78bfa', padding: '0 6px', opacity: 0.7 }}>
              👤 {prompt.personalisedName}
            </span>
          )}
          <button onClick={handleSend} title="Send to Mockup Tool" style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: sent ? '#4ade80' : '#3b82f6', padding: 4, display: 'flex', alignItems: 'center',
          }}>
            {sent ? <Check size={14} /> : <Send size={14} />}
          </button>
          <button onClick={onDelete} title="Delete" style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: '#334155', padding: 4, display: 'flex', alignItems: 'center',
          }}
            onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
            onMouseLeave={e => e.currentTarget.style.color = '#334155'}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Concept */}
      <div style={{ padding: '12px 16px', borderBottom: '1px solid #0f172a' }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: '#475569', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Concept</div>
        <div style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.5 }}>{prompt.concept}</div>
        {prompt.rationale && (
          <div style={{ fontSize: 12, color: '#475569', marginTop: 6, fontStyle: 'italic' }}>{prompt.rationale}</div>
        )}
      </div>

      {/* Design Prompt + Style Guide side by side */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0 }}>
        <div style={{ padding: '12px 16px', borderRight: '1px solid #0f172a' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#475569', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Design Prompt</div>
          <CopyableText text={prompt.designPrompt} accent="#7c3aed" />
        </div>
        <div style={{ padding: '12px 16px' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#475569', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Style Guide</div>
          <CopyableText text={prompt.styleGuide} accent="#0e7490" />
        </div>
      </div>
    </div>
  )
}

function CopyableText({ text, accent }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard.writeText(text || '')
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }
  return (
    <div style={{
      position: 'relative', background: '#0a0a0f',
      border: `1px solid ${accent}33`, borderRadius: 6,
      padding: '8px 32px 8px 10px',
      fontSize: 12, color: '#94a3b8', lineHeight: 1.55,
    }}>
      {text || '—'}
      <button onClick={copy} title="Copy" style={{
        position: 'absolute', top: 6, right: 6,
        background: 'none', border: 'none', cursor: 'pointer',
        color: copied ? '#4ade80' : '#334155', padding: 2,
        display: 'flex', alignItems: 'center',
      }}>
        {copied ? <Check size={12} /> : <Copy size={12} />}
      </button>
    </div>
  )
}

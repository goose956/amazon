import { Download, Copy, Check, Bookmark, BookmarkCheck } from 'lucide-react'
import { useState } from 'react'

export default function IdeasTable({ ideas, keyword, onSaved }) {
  if (!ideas || ideas.length === 0) return (
    <div style={{ padding: 40, textAlign: 'center', color: '#334155' }}>
      No ideas generated yet. Run a search first.
    </div>
  )

  const exportCSV = () => {
    const headers = ['#', 'Product Type', 'Concept', 'Price Range', 'Rationale', 'Design Prompt', 'Style Guide']
    const rows = ideas.map((idea, i) => [
      i + 1,
      idea.productType,
      idea.concept,
      idea.priceRange,
      idea.rationale,
      idea.designPrompt,
      idea.styleGuide,
    ])
    const csv = [headers, ...rows]
      .map(row => row.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ideas-${keyword.replace(/\s+/g, '-')}-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        <button onClick={exportCSV} style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '7px 14px', borderRadius: 6,
          border: '1px solid #1e3a5f', background: '#0d1f3c',
          color: '#93c5fd', fontSize: 13, fontWeight: 500, cursor: 'pointer',
        }}>
          <Download size={14} /> Export CSV
        </button>
      </div>

      <div style={{ borderRadius: 8, border: '1px solid #1e293b', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
          <colgroup>
            <col style={{ width: 32 }} />
            <col style={{ width: 90 }} />
            <col style={{ width: '18%' }} />
            <col style={{ width: 80 }} />
            <col style={{ width: '25%' }} />
            <col style={{ width: '25%' }} />
            <col style={{ width: 44 }} />
          </colgroup>
          <thead>
            <tr style={{ background: '#0d1117', borderBottom: '1px solid #1e293b' }}>
              {['#', 'Type', 'Concept & Rationale', 'Price', 'Design Prompt', 'Style Guide', ''].map((h, i) => (
                <th key={i} style={{
                  padding: '9px 14px', textAlign: 'left',
                  color: '#475569', fontSize: 12, fontWeight: 500,
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ideas.map((idea, i) => (
              <IdeaRow key={i} idea={idea} index={i} keyword={keyword} onSaved={onSaved} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function IdeaRow({ idea, index, keyword, onSaved }) {
  const [saved, setSaved] = useState(false)

  const handleSave = async () => {
    await window.api.savePrompt({ ...idea, keyword })
    setSaved(true)
    if (onSaved) onSaved()
  }

  return (
    <tr style={{
      borderBottom: '1px solid #0f172a',
      background: index % 2 === 0 ? 'transparent' : '#070b12',
      verticalAlign: 'top',
    }}>
      <td style={{ padding: '12px 14px', color: '#475569', fontSize: 12 }}>{index + 1}</td>

      <td style={{ padding: '12px 14px' }}>
        <span style={{
          display: 'inline-block', padding: '3px 9px', borderRadius: 12,
          background: '#1e293b', color: '#94a3b8', fontSize: 12, whiteSpace: 'nowrap',
        }}>
          {idea.productType}
        </span>
      </td>

      <td style={{ padding: '12px 14px' }}>
        <div style={{ color: '#e2e8f0', fontSize: 13, lineHeight: 1.5, marginBottom: 6 }}>
          {idea.concept}
        </div>
        {idea.rationale && (
          <div style={{ color: '#475569', fontSize: 12, lineHeight: 1.4, fontStyle: 'italic' }}>
            {idea.rationale}
          </div>
        )}
      </td>

      <td style={{ padding: '12px 14px', color: '#4ade80', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}>
        {idea.priceRange}
      </td>

      <td style={{ padding: '12px 14px' }}>
        <CopyableText text={idea.designPrompt} accent="#7c3aed" />
      </td>

      <td style={{ padding: '12px 14px' }}>
        <CopyableText text={idea.styleGuide} accent="#0e7490" />
      </td>

      <td style={{ padding: '12px 10px', textAlign: 'center' }}>
        <button onClick={handleSave} disabled={saved} title={saved ? 'Saved!' : 'Save idea'} style={{
          background: 'none', border: 'none', cursor: saved ? 'default' : 'pointer',
          color: saved ? '#4ade80' : '#334155', padding: 4, display: 'flex', alignItems: 'center',
          transition: 'color 0.2s',
        }}>
          {saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
        </button>
      </td>
    </tr>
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
      position: 'relative',
      background: '#0a0a0f',
      border: `1px solid ${accent}33`,
      borderRadius: 6,
      padding: '8px 32px 8px 10px',
      fontSize: 12,
      color: '#94a3b8',
      lineHeight: 1.55,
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

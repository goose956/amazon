export default function AnalysisPanel({ text }) {
  // Render markdown-ish text as formatted HTML blocks
  const lines = text.split('\n')

  return (
    <div style={{
      padding: '16px 20px',
      border: '1px solid #1e3a5f', borderTop: 'none',
      borderRadius: '0 0 8px 8px',
      background: '#060e1a',
      color: '#cbd5e1', fontSize: 13, lineHeight: 1.7,
    }}>
      {lines.map((line, i) => {
        if (line.startsWith('## ')) return (
          <h3 key={i} style={{ color: '#93c5fd', fontWeight: 600, fontSize: 14, margin: '16px 0 6px' }}>
            {line.replace('## ', '')}
          </h3>
        )
        if (line.startsWith('# ')) return (
          <h2 key={i} style={{ color: '#bfdbfe', fontWeight: 700, fontSize: 15, margin: '20px 0 8px' }}>
            {line.replace('# ', '')}
          </h2>
        )
        if (line.startsWith('### ')) return (
          <h4 key={i} style={{ color: '#7dd3fc', fontWeight: 600, fontSize: 13, margin: '12px 0 4px' }}>
            {line.replace('### ', '')}
          </h4>
        )
        if (line.startsWith('- ') || line.startsWith('* ')) return (
          <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 4, paddingLeft: 8 }}>
            <span style={{ color: '#3b82f6', marginTop: 2, flexShrink: 0 }}>•</span>
            <span>{formatInline(line.slice(2))}</span>
          </div>
        )
        if (/^\d+\.\s/.test(line)) return (
          <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 4, paddingLeft: 8 }}>
            <span style={{ color: '#3b82f6', flexShrink: 0, minWidth: 18 }}>{line.match(/^\d+/)[0]}.</span>
            <span>{formatInline(line.replace(/^\d+\.\s/, ''))}</span>
          </div>
        )
        if (line.trim() === '') return <div key={i} style={{ height: 8 }} />
        return <p key={i} style={{ marginBottom: 4 }}>{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text) {
  // Bold: **text**
  const parts = text.split(/(\*\*[^*]+\*\*)/)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} style={{ color: '#e2e8f0', fontWeight: 600 }}>{part.slice(2, -2)}</strong>
    }
    return part
  })
}

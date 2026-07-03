import { useState } from 'react'
import { Save, Plus, X } from 'lucide-react'

export default function SettingsView({ settings, onSave }) {
  const [form, setForm] = useState({ ...settings })
  const [newProduct, setNewProduct] = useState('')
  const [saved, setSaved] = useState(false)

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const addProduct = () => {
    const trimmed = newProduct.trim().toLowerCase()
    if (trimmed && !form.productTypes.includes(trimmed)) {
      set('productTypes', [...form.productTypes, trimmed])
    }
    setNewProduct('')
  }

  const removeProduct = (p) => set('productTypes', form.productTypes.filter(x => x !== p))

  const handleSave = async () => {
    await onSave(form)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: 32 }}>
      <div style={{ maxWidth: 560, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 28 }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 600, color: '#f1f5f9', marginBottom: 4 }}>Settings</h2>
          <p style={{ color: '#64748b', fontSize: 13 }}>Configure your API keys and product catalogue.</p>
        </div>

        <Section title="Zyte API Key" hint="Find it at app.zyte.com → API & Integrations → API Keys">
          <Input
            type="password"
            value={form.zyteKey || ''}
            onChange={e => set('zyteKey', e.target.value)}
            placeholder="xxxxxxxxxxxxxxxxxxxx"
          />
        </Section>

        <Section title="Anthropic API Key" hint="Find it at console.anthropic.com → API Keys">
          <Input
            type="password"
            value={form.anthropicKey}
            onChange={e => set('anthropicKey', e.target.value)}
            placeholder="sk-ant-xxxxxxxxxxxx"
          />
        </Section>

        <Section title="Marketplace">
          <div style={{ display: 'flex', gap: 8 }}>
            {['amazon.co.uk', 'amazon.com'].map(m => (
              <button key={m} onClick={() => set('marketplace', m)} style={{
                padding: '7px 16px', borderRadius: 6, border: '1px solid',
                borderColor: form.marketplace === m ? '#3b82f6' : '#1e293b',
                background: form.marketplace === m ? '#1d3461' : '#0d1117',
                color: form.marketplace === m ? '#93c5fd' : '#64748b',
                cursor: 'pointer', fontSize: 13, fontWeight: 500,
              }}>
                {m}
              </button>
            ))}
          </div>
        </Section>

        <Section title="Product Types" hint="What you can produce — used by the AI to suggest ideas">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            {form.productTypes.map(p => (
              <span key={p} style={{
                display: 'flex', alignItems: 'center', gap: 4,
                padding: '4px 10px', borderRadius: 20, background: '#1e293b',
                color: '#94a3b8', fontSize: 13,
              }}>
                {p}
                <button onClick={() => removeProduct(p)} style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: '#475569', display: 'flex', padding: 0,
                }}>
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Input
              value={newProduct}
              onChange={e => setNewProduct(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addProduct()}
              placeholder="e.g. tote bags"
              style={{ flex: 1 }}
            />
            <button onClick={addProduct} style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '8px 14px', borderRadius: 6, border: '1px solid #1e293b',
              background: '#0d1117', color: '#94a3b8', cursor: 'pointer', fontSize: 13,
            }}>
              <Plus size={14} /> Add
            </button>
          </div>
        </Section>

        <button onClick={handleSave} style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          padding: '10px 20px', borderRadius: 8, border: 'none', cursor: 'pointer',
          background: saved ? '#166534' : '#2563eb',
          color: '#fff', fontSize: 14, fontWeight: 600, alignSelf: 'flex-start',
          transition: 'background 0.2s',
        }}>
          <Save size={15} />
          {saved ? 'Saved!' : 'Save Settings'}
        </button>
      </div>
    </div>
  )
}

function Section({ title, hint, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div>
        <div style={{ fontWeight: 500, color: '#cbd5e1', fontSize: 14 }}>{title}</div>
        {hint && <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>{hint}</div>}
      </div>
      {children}
    </div>
  )
}

function Input({ style, ...props }) {
  return (
    <input {...props} style={{
      padding: '8px 12px', borderRadius: 6,
      border: '1px solid #1e293b', background: '#0d1117',
      color: '#e2e8f0', fontSize: 13, outline: 'none', width: '100%',
      ...style,
    }} />
  )
}

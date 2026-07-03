import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Star, ExternalLink } from 'lucide-react'

export default function ResultsTable({ products }) {
  return (
    <div style={{ borderRadius: 8, border: '1px solid #1e293b', overflow: 'hidden' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#0d1117', borderBottom: '1px solid #1e293b' }}>
            {['#', '', 'Product', 'Reviews', 'Rating', 'Price', 'Brand', ''].map((h, i) => (
              <th key={i} style={{
                padding: '9px 12px', textAlign: i === 0 ? 'center' : 'left',
                color: '#475569', fontSize: 12, fontWeight: 500, whiteSpace: 'nowrap',
              }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {products.map((p, i) => (
            <ProductRow key={p.asin || i} product={p} rank={i + 1} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ProductRow({ product: p, rank }) {
  const [popupPos, setPopupPos] = useState(null) // { x, y } or null

  const reviewCount = p.reviewsCount ?? p.numberOfReviews ?? p.reviews ?? 0
  const rating = p.stars ?? p.rating ?? 0
  const rawPrice = p.price
  const price = rawPrice == null ? '—'
    : typeof rawPrice === 'object' ? `${rawPrice.currency || '£'}${Number(rawPrice.value).toFixed(2)}`
    : typeof rawPrice === 'number' ? `£${rawPrice.toFixed(2)}`
    : rawPrice
  const title = p.title || p.name || 'Untitled'
  const brand = p.brand || p.sellerName || '—'
  const url = p.url || p.productUrl
  const isHigh = reviewCount >= 500

  const handleMouseMove = (e) => {
    setPopupPos({ x: e.clientX, y: e.clientY })
  }

  return (
    <tr style={{
      borderBottom: '1px solid #0f172a',
      background: rank % 2 === 0 ? '#070b12' : 'transparent',
    }}>
      <td style={{ padding: '10px 12px', textAlign: 'center', color: '#475569', fontSize: 12 }}>
        {rank}
      </td>

      <td style={{ padding: '6px 8px 6px 12px', width: 56 }}>
        {p.imageUrl ? (
          <>
            <img
              src={p.imageUrl}
              alt=""
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setPopupPos(null)}
              style={{
                width: 44, height: 44, objectFit: 'contain',
                borderRadius: 4, background: '#fff', cursor: 'zoom-in', display: 'block',
              }}
            />
            {popupPos && createPortal(
              <div style={{
                position: 'fixed',
                left: popupPos.x + 16,
                top: Math.min(popupPos.y - 200, window.innerHeight - 440),
                zIndex: 99999,
                pointerEvents: 'none',
                background: '#0d1117',
                border: '1px solid #334155',
                borderRadius: 10,
                padding: 10,
                boxShadow: '0 20px 60px rgba(0,0,0,0.9)',
              }}>
                <img src={p.imageUrl} alt="" style={{
                  width: 380, height: 380, objectFit: 'contain',
                  borderRadius: 6, background: '#fff', display: 'block',
                }} />
                <div style={{
                  marginTop: 8, fontSize: 11, color: '#64748b', lineHeight: 1.4,
                  width: 380, overflow: 'hidden', display: '-webkit-box',
                  WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                }}>
                  {title}
                </div>
              </div>,
              document.body
            )}
          </>
        ) : (
          <div style={{ width: 44, height: 44, borderRadius: 4, background: '#1e293b' }} />
        )}
      </td>

      <td style={{ padding: '10px 12px', maxWidth: 340 }}>
        <div style={{
          color: '#cbd5e1', fontSize: 13, lineHeight: 1.4,
          overflow: 'hidden', display: '-webkit-box',
          WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
        }}>
          {title}
        </div>
        {p.asin && (
          <div style={{ fontSize: 11, color: '#334155', marginTop: 2 }}>ASIN: {p.asin}</div>
        )}
      </td>

      <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
        <span style={{ fontWeight: 600, fontSize: 13, color: isHigh ? '#4ade80' : '#e2e8f0' }}>
          {reviewCount.toLocaleString()}
        </span>
      </td>

      <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
        {rating > 0 ? (
          <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13 }}>
            <Star size={12} style={{ color: '#fbbf24', fill: '#fbbf24' }} />
            <span style={{ color: '#e2e8f0' }}>{Number(rating).toFixed(1)}</span>
          </span>
        ) : <span style={{ color: '#334155' }}>—</span>}
      </td>

      <td style={{ padding: '10px 12px', color: '#94a3b8', fontSize: 13, whiteSpace: 'nowrap' }}>
        {price}
      </td>

      <td style={{ padding: '10px 12px', color: '#64748b', fontSize: 13 }}>
        {brand}
      </td>

      <td style={{ padding: '10px 12px' }}>
        {url && (
          <button
            onClick={() => window.api.openUrl(url)}
            title="View on Amazon"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#3b82f6', display: 'flex', alignItems: 'center', padding: 0 }}
          >
            <ExternalLink size={14} />
          </button>
        )}
      </td>
    </tr>
  )
}

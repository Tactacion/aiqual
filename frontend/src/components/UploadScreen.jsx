import { useState, useRef } from 'react'

const FEATURES = [
  {
    title: 'Persona Extraction',
    desc: 'Auto-clusters respondents into distinct AI archetypes grounded in real data patterns',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--gray-600)" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
      </svg>
    ),
  },
  {
    title: 'Parallel Agents',
    desc: 'All persona agents run concurrently via Kimi K2.5 with reasoning-enhanced responses',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--gray-600)" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
      </svg>
    ),
  },
  {
    title: 'Grounded Outputs',
    desc: 'Every synthetic response is anchored to real respondent data with full provenance tracking',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--gray-600)" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
      </svg>
    ),
  },
]

export default function UploadScreen({ onUploaded }) {
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)
  const fileRef = useRef()

  const handleFile = async (file) => {
    if (!file || !file.name.endsWith('.csv')) {
      setError('Please upload a CSV file')
      return
    }
    setUploading(true)
    setError(null)

    const form = new FormData()
    form.append('file', file)

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Upload failed')
      onUploaded(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '75vh' }}>
      {/* Hero */}
      <div className="animate-fade-up" style={{ textAlign: 'center', marginBottom: 56, maxWidth: 640 }}>
        <div className="badge badge-gray" style={{ marginBottom: 24, display: 'inline-flex' }}>
          <span className="status-dot active" style={{ width: 6, height: 6 }} />
          <span>Multi-Agent Swarm Architecture</span>
        </div>

        <h2 style={{
          fontSize: 48,
          fontWeight: 700,
          color: 'var(--black)',
          letterSpacing: '-1px',
          lineHeight: 1.1,
          marginBottom: 20,
        }}>
          Simulate Any Survey,
          <br />
          <span style={{ color: 'var(--orange)' }}>Grounded in Real Data</span>
        </h2>

        <p style={{
          fontSize: 18,
          color: 'var(--gray-500)',
          lineHeight: 1.6,
          maxWidth: 520,
          margin: '0 auto',
        }}>
          Upload real survey responses. We extract persona archetypes, then run
          new questions through parallel AI agents — each grounded in actual
          respondent patterns.
        </p>
      </div>

      {/* Upload Zone */}
      <div
        className={`upload-zone animate-fade-up stagger-2 ${dragging ? 'dragging' : ''}`}
        style={{
          width: '100%',
          maxWidth: 560,
          padding: 56,
          textAlign: 'center',
          cursor: uploading ? 'wait' : 'pointer',
          opacity: uploading ? 0.7 : 1,
          position: 'relative',
        }}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          handleFile(e.dataTransfer.files[0])
        }}
        onClick={() => fileRef.current?.click()}
      >
        {/* Dot grid background */}
        <div className="dot-grid" style={{ position: 'absolute', inset: 0, opacity: 0.4, borderRadius: 'inherit' }} />

        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          style={{ display: 'none' }}
          onChange={(e) => handleFile(e.target.files[0])}
        />

        {uploading ? (
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <div style={{
              width: 56,
              height: 56,
              borderRadius: 'var(--radius-xl)',
              background: 'var(--orange-light)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <svg style={{ width: 24, height: 24, color: 'var(--orange)', animation: 'spin 1s linear infinite' }} viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeDasharray="60" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--black)' }}>Analyzing your survey data</p>
              <p style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 4 }}>Detecting demographics and response patterns...</p>
            </div>
          </div>
        ) : (
          <div style={{ position: 'relative' }}>
            <div style={{
              width: 64,
              height: 64,
              margin: '0 auto 20px',
              borderRadius: 'var(--radius-xl)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: dragging ? 'var(--orange-light)' : 'var(--gray-50)',
              transition: 'all 0.5s var(--ease-smooth)',
              transform: dragging ? 'scale(1.1)' : 'scale(1)',
            }}>
              <svg style={{ width: 28, height: 28, color: dragging ? 'var(--orange)' : 'var(--gray-400)', transition: 'color 0.3s' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
              </svg>
            </div>
            <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--black)', marginBottom: 6 }}>
              Drop your survey CSV here, or click to browse
            </p>
            <p style={{ fontSize: 12, color: 'var(--gray-400)' }}>
              Include demographic columns + at least one open-ended response column
            </p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 20 }}>
              {['CSV', 'TSV', 'Excel'].map((fmt, i) => (
                <span key={fmt} className={i === 0 ? 'badge badge-orange' : 'badge badge-gray'}>
                  .{fmt.toLowerCase()}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="animate-scale-in" style={{ marginTop: 20 }}>
          <div className="badge badge-red" style={{ padding: '8px 16px', fontSize: 13, gap: 8 }}>
            <svg style={{ width: 16, height: 16, flexShrink: 0 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            {error}
          </div>
        </div>
      )}

      {/* Feature cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginTop: 64, maxWidth: 768, width: '100%' }}>
        {FEATURES.map((f, i) => (
          <div
            key={f.title}
            className={`card animate-fade-up stagger-${i + 4}`}
            style={{
              padding: 24,
              borderRadius: 'var(--radius-lg)',
              transition: 'all 0.5s var(--ease-smooth)',
            }}
          >
            <div style={{
              width: 40,
              height: 40,
              borderRadius: 'var(--radius)',
              background: 'var(--gray-50)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}>
              {f.icon}
            </div>
            <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--black)', marginBottom: 6 }}>{f.title}</h3>
            <p style={{ fontSize: 12, color: 'var(--gray-500)', lineHeight: 1.5 }}>{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

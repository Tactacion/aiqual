import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { generateOntology } from '../api'

export default function Home() {
  const navigate = useNavigate()
  const [files, setFiles] = useState([])
  const [requirement, setRequirement] = useState('')
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef(null)

  const ALLOWED = ['.pdf', '.md', '.txt', '.markdown']

  const addFiles = (newFiles) => {
    const valid = Array.from(newFiles).filter(f =>
      ALLOWED.some(ext => f.name.toLowerCase().endsWith(ext))
    )
    setFiles(prev => {
      const names = new Set(prev.map(f => f.name))
      return [...prev, ...valid.filter(f => !names.has(f.name))]
    })
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    addFiles(e.dataTransfer.files)
  }

  const removeFile = (name) => setFiles(prev => prev.filter(f => f.name !== name))

  const handleSubmit = async () => {
    if (!files.length || !requirement.trim()) return
    setLoading(true)
    setError('')
    try {
      const fd = new FormData()
      files.forEach(f => fd.append('files', f))
      fd.append('simulation_requirement', requirement)
      const res = await generateOntology(fd)
      const { project_id } = res.data.data
      navigate(`/process/${project_id}`)
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to create project')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--black)', display: 'flex', flexDirection: 'column' }}>
      {/* Nav */}
      <header style={{
        height: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 32px',
        borderBottom: '1px solid var(--gray-800)',
      }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: 18, color: 'var(--white)', letterSpacing: '-0.5px' }}>
          AIQUAL
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 12px', borderRadius: 20, border: '1px solid var(--gray-700)' }}>
          <span className="status-dot active" style={{ width: 6, height: 6 }} />
          <span style={{ fontSize: 10, color: 'var(--gray-400)', fontWeight: 500 }}>Moonshot AI</span>
        </div>
      </header>

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px' }}>
        <div style={{ width: '100%', maxWidth: 680 }}>
          {/* Hero */}
          <div style={{ textAlign: 'center', marginBottom: 48 }} className="animate-fade-up">
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 12px',
              background: 'var(--gray-800)',
              borderRadius: 20,
              marginBottom: 20,
            }}>
              <span style={{ fontSize: 10, color: 'var(--orange)', fontFamily: 'var(--font-mono)', fontWeight: 600, letterSpacing: '1px' }}>
                SOCIAL SIMULATION
              </span>
            </div>
            <h1 style={{ fontSize: 36, fontWeight: 800, color: 'var(--white)', margin: '0 0 12px', lineHeight: 1.2, fontFamily: 'var(--font-mono)' }}>
              AI Social Media<br />
              <span style={{ color: 'var(--orange)' }}>Simulation Platform</span>
            </h1>
            <p style={{ fontSize: 15, color: 'var(--gray-400)', margin: 0, lineHeight: 1.6 }}>
              Upload documents, build a knowledge graph, simulate agent behavior on Twitter &amp; Reddit
            </p>
          </div>

          {/* Form Card */}
          <div style={{
            background: 'var(--gray-800)',
            border: '1px solid var(--gray-700)',
            borderRadius: 'var(--radius-xl)',
            padding: 32,
          }} className="animate-fade-up stagger-2">

            {/* Upload Zone */}
            <div style={{ marginBottom: 24 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-400)', letterSpacing: '0.5px', fontFamily: 'var(--font-mono)', display: 'block', marginBottom: 10 }}>
                DOCUMENTS
              </label>
              <div
                className={`upload-zone ${dragging ? 'dragging' : ''}`}
                style={{
                  padding: '32px 24px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  borderColor: dragging ? 'var(--orange)' : 'var(--gray-600)',
                  background: dragging ? 'rgba(255,69,0,0.08)' : 'var(--gray-800)',
                }}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
              >
                <div style={{ fontSize: 28, marginBottom: 8 }}>📄</div>
                <p style={{ margin: '0 0 4px', fontSize: 14, color: 'var(--gray-300)', fontWeight: 500 }}>
                  Drop files here or click to browse
                </p>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--gray-500)' }}>
                  PDF, MD, TXT, Markdown
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.md,.txt,.markdown"
                  style={{ display: 'none' }}
                  onChange={(e) => addFiles(e.target.files)}
                />
              </div>

              {files.length > 0 && (
                <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {files.map(f => (
                    <div key={f.name} style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      background: 'var(--gray-700)',
                      borderRadius: 'var(--radius)',
                      border: '1px solid var(--gray-600)',
                    }}>
                      <span style={{ fontSize: 13, color: 'var(--gray-200)', fontFamily: 'var(--font-mono)' }}>
                        {f.name}
                      </span>
                      <button
                        onClick={() => removeFile(f.name)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-500)', fontSize: 16, padding: '0 4px', lineHeight: 1 }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Requirement */}
            <div style={{ marginBottom: 28 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-400)', letterSpacing: '0.5px', fontFamily: 'var(--font-mono)', display: 'block', marginBottom: 10 }}>
                SIMULATION REQUIREMENT
              </label>
              <textarea
                className="input input-mono"
                rows={4}
                value={requirement}
                onChange={e => setRequirement(e.target.value)}
                placeholder="Describe what you want to simulate on social media (e.g. 'Analyze how misinformation about climate change spreads on Twitter and Reddit')"
                style={{
                  resize: 'vertical',
                  background: 'var(--gray-700)',
                  borderColor: 'var(--gray-600)',
                  color: 'var(--white)',
                }}
              />
            </div>

            {error && (
              <div style={{
                padding: '10px 14px',
                background: 'var(--red-light)',
                border: '1px solid var(--red)',
                borderRadius: 'var(--radius)',
                marginBottom: 16,
                fontSize: 13,
                color: '#C62828',
              }}>
                {error}
              </div>
            )}

            <button
              className="btn-primary"
              disabled={!files.length || !requirement.trim() || loading}
              onClick={handleSubmit}
              style={{ width: '100%', justifyContent: 'center', fontSize: 13 }}
            >
              {loading ? (
                <>
                  <span style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                  Analyzing documents...
                </>
              ) : (
                <>→ Build Knowledge Graph</>
              )}
            </button>
          </div>

          <p style={{ textAlign: 'center', marginTop: 20, fontSize: 12, color: 'var(--gray-600)' }}>
            Documents are processed locally · Powered by Moonshot AI + Zep Cloud
          </p>
        </div>
      </main>
    </div>
  )
}

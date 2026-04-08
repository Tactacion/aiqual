import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getReport, getSimulation, getProject, getGraphData } from '../api'
import GraphPanel from '../components/GraphPanel'

export default function ReportView() {
  const { reportId } = useParams()
  const navigate = useNavigate()
  const [report, setReport] = useState(null)
  const [graphData, setGraphData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!reportId) return
    const load = async () => {
      try {
        const repRes = await getReport(reportId)
        const rep = repRes.data.data
        setReport(rep)

        if (rep.simulation_id) {
          const simRes = await getSimulation(rep.simulation_id)
          const sim = simRes.data.data
          if (sim.project_id) {
            const projRes = await getProject(sim.project_id)
            const proj = projRes.data.data
            if (proj.graph_id) {
              const graphRes = await getGraphData(proj.graph_id)
              setGraphData(graphRes.data.data)
            }
          }
        }
      } catch (err) {
        setError(err.response?.data?.message || err.message || 'Failed to load report')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [reportId])

  if (loading) return <LoadingScreen />
  if (error) return <ErrorScreen error={error} onBack={() => navigate('/')} />

  return (
    <div style={{ minHeight: '100vh', background: 'var(--black)', display: 'flex', flexDirection: 'column' }}>
      <header style={{ height: 54, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', borderBottom: '1px solid var(--gray-800)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-500)', fontSize: 12 }}>← Home</button>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--gray-400)', fontWeight: 600 }}>AIQUAL / Report</span>
        </div>
        <button
          className="btn-primary"
          onClick={() => navigate(`/interaction/${reportId}`)}
          style={{ fontSize: 12, padding: '8px 16px' }}
        >
          💬 Chat with Report
        </button>
      </header>

      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 480px', overflow: 'hidden', height: 'calc(100vh - 54px)' }}>
        {/* Graph */}
        <div style={{ padding: 16, overflow: 'hidden' }}>
          <GraphPanel graphData={graphData} loading={false} currentPhase={2} isSimulating={false} onRefresh={() => {}} />
        </div>

        {/* Report Content */}
        <div style={{ borderLeft: '1px solid var(--gray-800)', background: 'var(--gray-900)', padding: 20, overflowY: 'auto' }}>
          <h2 style={{ margin: '0 0 20px', fontSize: 18, fontWeight: 700, color: 'var(--white)', fontFamily: 'var(--font-mono)' }}>
            Simulation Report
          </h2>

          {report ? (
            <ReportContent report={report} />
          ) : (
            <p style={{ color: 'var(--gray-500)', fontSize: 13 }}>No report data available.</p>
          )}
        </div>
      </div>
    </div>
  )
}

function ReportContent({ report }) {
  const sections = report.sections || report.content || {}

  if (typeof sections === 'string') {
    return (
      <div style={{ fontSize: 13, color: 'var(--gray-300)', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
        {sections}
      </div>
    )
  }

  if (Array.isArray(sections)) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {sections.map((section, i) => (
          <ReportSection key={i} section={section} />
        ))}
      </div>
    )
  }

  if (typeof sections === 'object') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {Object.entries(sections).map(([key, value]) => (
          <ReportSection key={key} section={{ title: key, content: value }} />
        ))}
      </div>
    )
  }

  return <pre style={{ fontSize: 12, color: 'var(--gray-400)', whiteSpace: 'pre-wrap' }}>{JSON.stringify(report, null, 2)}</pre>
}

function ReportSection({ section }) {
  const [expanded, setExpanded] = useState(true)
  const title = section.title || section.name || 'Section'
  const content = section.content || section.text || section.body || ''

  return (
    <div style={{ background: 'var(--gray-800)', border: '1px solid var(--gray-700)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
      <button
        onClick={() => setExpanded(v => !v)}
        style={{ width: '100%', padding: '12px 16px', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
      >
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--white)', textAlign: 'left' }}>{title}</span>
        <span style={{ color: 'var(--gray-500)', fontSize: 16, transform: expanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }}>›</span>
      </button>
      {expanded && (
        <div style={{ padding: '0 16px 16px', fontSize: 13, color: 'var(--gray-300)', lineHeight: 1.8, borderTop: '1px solid var(--gray-700)', paddingTop: 12 }}>
          {typeof content === 'string' ? (
            <div style={{ whiteSpace: 'pre-wrap' }}>{content}</div>
          ) : (
            <pre style={{ fontSize: 12, whiteSpace: 'pre-wrap', margin: 0 }}>{JSON.stringify(content, null, 2)}</pre>
          )}
        </div>
      )}
    </div>
  )
}

function LoadingScreen() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--black)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 32, height: 32, border: '3px solid var(--gray-700)', borderTopColor: 'var(--orange)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <p style={{ color: 'var(--gray-500)', fontSize: 13 }}>Loading report…</p>
      </div>
    </div>
  )
}

function ErrorScreen({ error, onBack }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--black)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <p style={{ color: 'var(--red)', fontSize: 14, marginBottom: 16 }}>{error}</p>
        <button className="btn-secondary" onClick={onBack}>← Go Home</button>
      </div>
    </div>
  )
}

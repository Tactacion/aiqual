import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getSimulation, getProject, getGraphData, getSimulationConfig } from '../api'
import GraphPanel from '../components/GraphPanel'

export default function SimulationRunView() {
  const { simulationId } = useParams()
  const navigate = useNavigate()
  const [graphData, setGraphData] = useState(null)
  const [loading, setLoading] = useState(true)
  const graphIntervalRef = useRef(null)

  useEffect(() => {
    if (!simulationId) return
    const load = async () => {
      try {
        const simRes = await getSimulation(simulationId)
        const sim = simRes.data.data
        if (sim.project_id) {
          const projRes = await getProject(sim.project_id)
          const proj = projRes.data.data
          if (proj.graph_id) {
            const graphRes = await getGraphData(proj.graph_id)
            setGraphData(graphRes.data.data)
            // Refresh graph every 30s during simulation
            graphIntervalRef.current = setInterval(async () => {
              try {
                const r = await getGraphData(proj.graph_id)
                setGraphData(r.data.data)
              } catch { /* ignore */ }
            }, 30000)
          }
        }
      } catch { /* ignore */ }
      finally { setLoading(false) }
    }
    load()
    return () => clearInterval(graphIntervalRef.current)
  }, [simulationId])

  return (
    <div style={{ minHeight: '100vh', background: 'var(--black)', display: 'flex', flexDirection: 'column' }}>
      <header style={{ height: 54, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', borderBottom: '1px solid var(--gray-800)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-500)', fontSize: 12 }}>← Back</button>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--gray-400)', fontWeight: 600 }}>AIQUAL / SimRun</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="status-dot processing" />
          <span style={{ fontSize: 11, color: 'var(--orange)', fontFamily: 'var(--font-mono)' }}>LIVE</span>
        </div>
      </header>
      <div style={{ flex: 1, padding: 16 }}>
        <GraphPanel graphData={graphData} loading={loading} currentPhase={2} isSimulating={true} onRefresh={() => {}} />
      </div>
    </div>
  )
}

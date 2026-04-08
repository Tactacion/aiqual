import { useState, useEffect } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { getSimulation, getProject, getGraphData, getEnvStatus, closeSimulationEnv, stopSimulation } from '../api'
import GraphPanel from '../components/GraphPanel'
import Step3Simulation from '../components/Step3Simulation'

export default function SimulationView() {
  const { simulationId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const maxRounds = location.state?.maxRounds || 10

  const [simulation, setSimulation] = useState(null)
  const [graphData, setGraphData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!simulationId) return
    const load = async () => {
      try {
        const simRes = await getSimulation(simulationId)
        const sim = simRes.data.data
        setSimulation(sim)

        // Check if env is alive and clean up
        try {
          const envRes = await getEnvStatus({ simulation_id: simulationId })
          if (envRes.data.data?.env_alive) {
            await stopSimulation({ simulation_id: simulationId })
            await closeSimulationEnv({ simulation_id: simulationId, timeout: 10 })
          }
        } catch { /* ignore */ }

        // Load graph
        if (sim.project_id) {
          const projRes = await getProject(sim.project_id)
          const proj = projRes.data.data
          if (proj.graph_id) {
            const graphRes = await getGraphData(proj.graph_id)
            setGraphData(graphRes.data.data)
          }
        }
      } catch (err) {
        setError(err.response?.data?.message || err.message || 'Failed to load simulation')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [simulationId])

  if (loading) return <LoadingScreen />
  if (error) return <ErrorScreen error={error} onBack={() => navigate('/')} />

  return (
    <div style={{ minHeight: '100vh', background: 'var(--black)', display: 'flex', flexDirection: 'column' }}>
      <NavBar simulationId={simulationId} onBack={() => navigate(-1)} />
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 400px', overflow: 'hidden', height: 'calc(100vh - 54px)' }}>
        <div style={{ padding: 16, overflow: 'hidden' }}>
          <GraphPanel graphData={graphData} loading={false} currentPhase={2} isSimulating={false} onRefresh={() => {}} />
        </div>
        <div style={{ borderLeft: '1px solid var(--gray-800)', background: 'var(--gray-900)', padding: 16, overflowY: 'auto' }}>
          <Step3Simulation
            simulationId={simulationId}
            maxRounds={maxRounds}
            graphData={graphData}
            onSimulationDone={(reportId) => navigate(`/report/${reportId}`)}
            onBack={() => navigate(-1)}
          />
        </div>
      </div>
    </div>
  )
}

function NavBar({ simulationId, onBack }) {
  return (
    <header style={{ height: 54, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', borderBottom: '1px solid var(--gray-800)', flexShrink: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-500)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
          ← Back
        </button>
        <span style={{ color: 'var(--gray-700)' }}>|</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--gray-400)', fontWeight: 600 }}>AIQUAL</span>
        <span style={{ color: 'var(--gray-700)' }}>/</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--orange)' }}>{simulationId?.slice(0, 8)}…</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 12px', borderRadius: 16, border: '1px solid var(--orange)', background: 'rgba(255,69,0,0.08)' }}>
        <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--orange)' }}>03</span>
        <span style={{ fontSize: 11, color: 'var(--orange)' }}>Simulation</span>
      </div>
    </header>
  )
}

function LoadingScreen() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--black)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 32, height: 32, border: '3px solid var(--gray-700)', borderTopColor: 'var(--orange)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <p style={{ color: 'var(--gray-500)', fontSize: 13 }}>Loading simulation…</p>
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

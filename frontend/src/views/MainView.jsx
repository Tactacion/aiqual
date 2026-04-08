import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getProject, buildGraph, getTaskStatus, getGraphData } from '../api'
import GraphPanel from '../components/GraphPanel'
import Step1GraphBuild from '../components/Step1GraphBuild'
import Step2EnvSetup from '../components/Step2EnvSetup'

export default function MainView() {
  const { projectId } = useParams()
  const navigate = useNavigate()

  const [projectData, setProjectData] = useState(null)
  const [graphData, setGraphData] = useState(null)
  const [graphLoading, setGraphLoading] = useState(false)
  const [currentPhase, setCurrentPhase] = useState(0) // 0=ontology, 1=build, 2=complete
  const [step, setStep] = useState(1) // 1 or 2
  const [ontologyProgress, setOntologyProgress] = useState(null)
  const [buildProgress, setBuildProgress] = useState(null)
  const [systemLogs, setSystemLogs] = useState([])
  const [simulationId, setSimulationId] = useState(null)

  const taskIntervalRef = useRef(null)
  const graphIntervalRef = useRef(null)

  const addLog = useCallback((msg) => {
    if (!msg) return
    setSystemLogs(prev => [...prev.slice(-99), msg])
  }, [])

  const fetchGraphData = useCallback(async (graphId) => {
    if (!graphId) return
    setGraphLoading(true)
    try {
      const res = await getGraphData(graphId)
      setGraphData(res.data.data)
    } catch { /* ignore */ } finally {
      setGraphLoading(false)
    }
  }, [])

  const pollTaskStatus = useCallback(async (taskId, graphId) => {
    try {
      const res = await getTaskStatus(taskId)
      const d = res.data.data
      setBuildProgress({ progress: d.progress || 0, message: d.message || 'Building…' })
      if (d.message) addLog(d.message)

      if (d.status === 'completed') {
        clearInterval(taskIntervalRef.current)
        setCurrentPhase(2)
        addLog('Graph build complete!')
        await fetchGraphData(graphId)
        // Continue auto-refresh every 10s
        graphIntervalRef.current = setInterval(() => fetchGraphData(graphId), 10000)
      } else if (d.status === 'failed') {
        clearInterval(taskIntervalRef.current)
        addLog(`Build failed: ${d.error || d.message}`)
      }
    } catch { /* ignore */ }
  }, [addLog, fetchGraphData])

  useEffect(() => {
    if (!projectId) return

    const init = async () => {
      try {
        const res = await getProject(projectId)
        const p = res.data.data
        setProjectData(p)
        addLog(`Project loaded: ${p.project_id}`)

        // If graph already built
        if (p.graph_id) {
          if (p.status === 'completed' || p.status === 'graph_built') {
            setCurrentPhase(2)
            await fetchGraphData(p.graph_id)
          } else if (p.graph_build_task_id && p.status === 'building') {
            setCurrentPhase(1)
            taskIntervalRef.current = setInterval(() => pollTaskStatus(p.graph_build_task_id, p.graph_id), 2000)
          } else {
            // Ontology done, trigger build
            setCurrentPhase(0)
            setOntologyProgress({ message: 'Ontology generated, starting graph build…' })
            await triggerBuild(p.project_id, p.graph_id)
          }
        } else {
          // Ontology may still be generating
          setCurrentPhase(0)
          setOntologyProgress({ message: 'Generating ontology…' })
          // Poll project status until graph_id available
          pollProjectUntilGraphId(p.project_id)
        }
      } catch (err) {
        addLog(`Error loading project: ${err.message}`)
      }
    }

    init()
    return () => {
      clearInterval(taskIntervalRef.current)
      clearInterval(graphIntervalRef.current)
    }
  }, [projectId])

  const pollProjectUntilGraphId = async (pid) => {
    const interval = setInterval(async () => {
      try {
        const res = await getProject(pid)
        const p = res.data.data
        setProjectData(p)
        if (p.ontology_generation_message) {
          setOntologyProgress({ message: p.ontology_generation_message })
          addLog(p.ontology_generation_message)
        }
        if (p.graph_id) {
          clearInterval(interval)
          await triggerBuild(p.project_id, p.graph_id)
        }
      } catch { /* ignore */ }
    }, 2000)
  }

  const triggerBuild = async (pid, graphId) => {
    try {
      setCurrentPhase(1)
      const res = await buildGraph({ project_id: pid })
      const { task_id } = res.data.data
      addLog(`Graph build started (task: ${task_id})`)
      taskIntervalRef.current = setInterval(() => pollTaskStatus(task_id, graphId), 2000)
    } catch (err) {
      addLog(`Build error: ${err.message}`)
    }
  }

  const handleRefreshGraph = () => {
    if (projectData?.graph_id) fetchGraphData(projectData.graph_id)
  }

  const handleStep1Next = (simId) => {
    setSimulationId(simId)
    setStep(2)
  }

  const handleStep2Next = ({ maxRounds }) => {
    navigate(`/simulation/${simulationId}`, { state: { maxRounds } })
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--black)', display: 'flex', flexDirection: 'column' }}>
      {/* Navbar */}
      <header style={{
        height: 54,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        borderBottom: '1px solid var(--gray-800)',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button
            onClick={() => navigate('/')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-500)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}
          >
            ← Home
          </button>
          <span style={{ color: 'var(--gray-700)' }}>|</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--gray-400)', fontWeight: 600 }}>
            AIQUAL
          </span>
          {projectId && (
            <>
              <span style={{ color: 'var(--gray-700)' }}>/</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--orange)' }}>
                {projectId.slice(0, 8)}…
              </span>
            </>
          )}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <StepPill num={1} label="Build Graph" active={step === 1} done={step > 1} />
          <StepPill num={2} label="Setup Env" active={step === 2} done={false} />
        </div>
        <div style={{ width: 120 }} />
      </header>

      {/* Main Content */}
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 360px', gap: 0, overflow: 'hidden', height: 'calc(100vh - 54px)' }}>
        {/* Left: Graph Panel */}
        <div style={{ padding: 16, overflow: 'hidden' }}>
          <GraphPanel
            graphData={graphData}
            loading={graphLoading}
            currentPhase={currentPhase}
            isSimulating={false}
            onRefresh={handleRefreshGraph}
          />
        </div>

        {/* Right: Step Panel */}
        <div style={{
          borderLeft: '1px solid var(--gray-800)',
          background: 'var(--gray-900)',
          padding: 16,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
        }}>
          {step === 1 ? (
            <Step1GraphBuild
              currentPhase={currentPhase}
              projectData={projectData}
              ontologyProgress={ontologyProgress}
              buildProgress={buildProgress}
              graphData={graphData}
              systemLogs={systemLogs}
              simulationId={simulationId}
              onNextStep={handleStep1Next}
            />
          ) : (
            <Step2EnvSetup
              simulationId={simulationId}
              projectData={projectData}
              graphData={graphData}
              onNextStep={handleStep2Next}
              onGoBack={() => setStep(1)}
            />
          )}
        </div>
      </div>
    </div>
  )
}

function StepPill({ num, label, active, done }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      padding: '4px 10px',
      borderRadius: 16,
      background: active ? 'var(--orange)' : done ? 'rgba(0,200,83,0.15)' : 'var(--gray-800)',
      border: `1px solid ${active ? 'var(--orange)' : done ? 'var(--green)' : 'var(--gray-700)'}`,
    }}>
      <span style={{ fontSize: 10, fontWeight: 700, fontFamily: 'var(--font-mono)', color: active ? '#fff' : done ? 'var(--green)' : 'var(--gray-600)' }}>
        {done ? '✓' : `0${num}`}
      </span>
      <span style={{ fontSize: 11, color: active ? '#fff' : done ? 'var(--green)' : 'var(--gray-600)' }}>
        {label}
      </span>
    </div>
  )
}

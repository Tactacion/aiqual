import { Routes, Route, Navigate } from 'react-router-dom'
import Home from './views/Home'
import MainView from './views/MainView'
import SimulationView from './views/SimulationView'
import SimulationRunView from './views/SimulationRunView'
import ReportView from './views/ReportView'
import InteractionView from './views/InteractionView'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/process/:projectId" element={<MainView />} />
      <Route path="/simulation/:simulationId" element={<SimulationView />} />
      <Route path="/simulation/:simulationId/start" element={<SimulationRunView />} />
      <Route path="/report/:reportId" element={<ReportView />} />
      <Route path="/interaction/:reportId" element={<InteractionView />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001'

const client = axios.create({
  baseURL: BASE_URL,
  timeout: 300_000,
})

const sleep = (ms) => new Promise(r => setTimeout(r, ms))

async function requestWithRetry(fn, retries = 3, delay = 1000) {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn()
    } catch (err) {
      if (i === retries - 1) throw err
      await sleep(delay * Math.pow(2, i))
    }
  }
}

// Graph API
export const generateOntology = (formData) =>
  requestWithRetry(() => client.post('/api/graph/ontology/generate', formData))

export const getProject = (projectId) =>
  requestWithRetry(() => client.get(`/api/graph/project/${projectId}`))

export const buildGraph = (data) =>
  requestWithRetry(() => client.post('/api/graph/build', data))

export const getTaskStatus = (taskId) =>
  requestWithRetry(() => client.get(`/api/graph/task/${taskId}`))

export const getGraphData = (graphId) =>
  requestWithRetry(() => client.get(`/api/graph/data/${graphId}`))

export const listProjects = () =>
  requestWithRetry(() => client.get('/api/graph/project/list'))

// Simulation API
export const createSimulation = (data) =>
  requestWithRetry(() => client.post('/api/simulation/create', data))

export const getSimulation = (simulationId) =>
  requestWithRetry(() => client.get(`/api/simulation/${simulationId}`))

export const prepareSimulation = (data) =>
  requestWithRetry(() => client.post('/api/simulation/prepare', data))

export const getPrepareStatus = (data) =>
  requestWithRetry(() => client.post('/api/simulation/prepare/status', data))

export const getSimulationProfilesRealtime = (simulationId, platform) =>
  requestWithRetry(() => client.get(`/api/simulation/${simulationId}/profiles/realtime`, { params: { platform } }))

export const getSimulationConfigRealtime = (simulationId) =>
  requestWithRetry(() => client.get(`/api/simulation/${simulationId}/config/realtime`))

export const getSimulationConfig = (simulationId) =>
  requestWithRetry(() => client.get(`/api/simulation/${simulationId}/config`))

export const getEnvStatus = (data) =>
  requestWithRetry(() => client.post('/api/simulation/env-status', data))

export const closeSimulationEnv = (data) =>
  requestWithRetry(() => client.post('/api/simulation/close-env', data))

export const startSimulation = (data) =>
  requestWithRetry(() => client.post('/api/simulation/start', data))

export const stopSimulation = (data) =>
  requestWithRetry(() => client.post('/api/simulation/stop', data))

export const getRunStatus = (simulationId) =>
  requestWithRetry(() => client.get(`/api/simulation/${simulationId}/run-status`))

export const getRunStatusDetail = (simulationId) =>
  requestWithRetry(() => client.get(`/api/simulation/${simulationId}/run-status/detail`))

// Report API
export const generateReport = (data) =>
  requestWithRetry(() => client.post('/api/report/generate', data))

export const getReport = (reportId) =>
  requestWithRetry(() => client.get(`/api/report/${reportId}`))

export const chatWithReport = (data) =>
  requestWithRetry(() => client.post('/api/report/chat', data))

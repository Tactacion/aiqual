# AIqual → True MiroFish Fork — Implementation Plan

## Summary
Port AIqual to be a feature-complete fork of MiroFish:
Social media agent simulation from documents → knowledge graph → OASIS sim → report.

**Stack:**
- Frontend: React 19 + React Router + D3.js (keep React, port MiroFish features)
- Backend: Flask 3 + Blueprints (replace FastAPI — match MiroFish exactly)
- LLM: Moonshot AI via OpenAI-compatible SDK (keep existing)
- Memory: Zep Cloud (new)
- Simulation: camel-oasis 0.2.5 + camel-ai 0.2.78 (new)

---

## Prerequisites (before any code)

1. **Python version** — OASIS requires Python 3.11 or 3.12. Verify: `python --version`. Use `pyenv` or `conda` to switch if needed.
2. **Zep Cloud signup** — Sign up at https://www.getzep.com (free tier). Copy the API key from the dashboard.
3. **Update `.env`** with `ZEP_API_KEY=<your-key>`.

---

## Phase 1 — Backend: Flask + Blueprints (replace FastAPI)

### Target structure
```
backend/
├── run.py
├── requirements.txt
├── app/
│   ├── __init__.py          # Flask app factory, register blueprints
│   ├── config.py            # LLM, Zep, OASIS, upload settings
│   ├── api/
│   │   ├── graph.py         # /api/graph blueprint
│   │   ├── simulation.py    # /api/simulation blueprint
│   │   └── report.py        # /api/report blueprint
│   ├── services/
│   │   ├── text_processor.py
│   │   ├── ontology_generator.py
│   │   ├── graph_builder.py
│   │   ├── zep_graph_memory_updater.py
│   │   ├── zep_entity_reader.py
│   │   ├── zep_tools.py
│   │   ├── oasis_profile_generator.py
│   │   ├── simulation_config_generator.py
│   │   ├── simulation_runner.py
│   │   ├── simulation_manager.py
│   │   ├── simulation_ipc.py
│   │   └── report_agent.py
│   ├── models/
│   │   ├── project.py
│   │   └── task.py
│   └── utils/
│       ├── file_parser.py   # PDF/MD/TXT via PyMuPDF
│       ├── llm_client.py    # Moonshot AI (OpenAI SDK + custom base_url)
│       ├── logger.py
│       ├── retry.py
│       └── zep_paging.py
```

### Step 1.1 — Scaffold Flask app + config
- `requirements.txt`: flask, flask-cors, openai, zep-cloud==3.13.0, camel-oasis==0.2.5, camel-ai==0.2.78, PyMuPDF, python-dotenv, pydantic
- `app/config.py`: read MOONSHOT_API_KEY, MOONSHOT_BASE_URL, MOONSHOT_MODEL, ZEP_API_KEY from env
- `app/__init__.py`: factory `create_app()`, register 3 blueprints, CORS
- `run.py`: validate config, run on port 5001

### Step 1.2 — Utils layer
- `llm_client.py`: OpenAI client pointed at `https://api.moonshot.cn/v1` with MOONSHOT_API_KEY
- `file_parser.py`: parse PDF (PyMuPDF), MD, TXT → plain text + metadata
- `logger.py`, `retry.py`, `zep_paging.py`: port directly from mirofish-ref

### Step 1.3 — Graph services (Zep + ontology)
- `text_processor.py`: chunk documents
- `ontology_generator.py`: LLM prompt → entity types + relationship types JSON
- `graph_builder.py`: push entities/edges to Zep, track task progress
- `zep_graph_memory_updater.py`, `zep_entity_reader.py`, `zep_tools.py`: port from mirofish-ref, replace OpenAI client with Moonshot client

### Step 1.4 — Graph blueprint (`/api/graph`)
All routes from mirofish-ref graph.py, adapted for Moonshot:
- `POST /api/graph/ontology/generate`
- `POST /api/graph/build`
- `GET /api/graph/task/<task_id>`, `GET /api/graph/tasks`
- `GET /api/graph/data/<graph_id>`
- Project CRUD routes

### Step 1.5 — Simulation services (OASIS)
- `oasis_profile_generator.py`: read Zep entities → generate social media agent profiles via Moonshot
- `simulation_config_generator.py`: build OASIS config JSON (Twitter + Reddit platforms)
- `simulation_runner.py`: spawn OASIS subprocess, capture output
- `simulation_manager.py`: in-memory state store for running simulations
- `simulation_ipc.py`: inter-process communication for live status

### Step 1.6 — Simulation blueprint (`/api/simulation`)
All routes from mirofish-ref simulation.py:
- Entity views, profile generation, config, start/stop
- Real-time status polling endpoints
- Agent action history + timeline

### Step 1.7 — Report services + blueprint (`/api/report`)
- `report_agent.py`: tool-calling agent (Moonshot) with Zep search + stats tools
- Report generation, sections, streaming logs, chat endpoint

---

## Phase 2 — Frontend: React with MiroFish Features

### New dependencies to add
```
d3@^7.9.0
react-router-dom@^6
axios@^1
```

### React Router routes (match MiroFish exactly)
```
/                              → Home.jsx
/process/:projectId            → MainView.jsx  (Steps 1–2)
/simulation/:simulationId      → SimulationView.jsx (Step 3 config)
/simulation/:simulationId/start → SimulationRunView.jsx (Step 3 run)
/report/:reportId              → ReportView.jsx
/interaction/:reportId         → InteractionView.jsx
```

### Step 2.1 — Router + layout
- Add react-router-dom, wrap App in `<BrowserRouter>`
- Global layout: dark sidebar nav, orange accents (keep existing design system)

### Step 2.2 — Home.jsx
- List existing projects (poll `/api/graph/project/list`)
- Create new project (upload documents)
- History browser panel

### Step 2.3 — GraphPanel.jsx (D3 force-directed graph)
Port GraphPanel.vue (1424 lines) to React:
- `useEffect` for D3 simulation lifecycle (cleanup on unmount)
- Force simulation: link, charge, center, collide, x/y
- Curved SVG paths for multi-edges + self-loops
- Node click → detail panel
- Drag, zoom, pan
- Entity-type color legend
- Real-time update support (incremental data updates)

### Step 2.4 — MainView.jsx + Step components
`MainView.jsx`: dual-panel layout (graph | step), view mode switcher (graph / split / workbench)

- `Step1GraphBuild.jsx`: upload PDF/MD/TXT, trigger ontology generation, show progress, display entity/relation counts
- `Step2EnvSetup.jsx`: agent profile cards, behavioral sliders (post frequency, sentiment, influence), platform config (Twitter + Reddit), rounds config, 24h heatmap

### Step 2.5 — SimulationView + SimulationRunView
- `SimulationView.jsx`: review config, edit profiles, launch simulation
- `SimulationRunView.jsx`: live action feed, per-platform metrics, timeline, stop button

### Step 2.6 — ReportView + InteractionView
- `ReportView.jsx`: render generated report sections
- `InteractionView.jsx`: chat interface connected to `/api/report/chat`, streaming responses

---

## Phase 3 — Configuration & Wiring

### `.env` additions
```
# Existing
MOONSHOT_API_KEY=...

# New
ZEP_API_KEY=...
MOONSHOT_BASE_URL=https://api.moonshot.cn/v1
MOONSHOT_MODEL=moonshot-v1-8k

# Backend
BACKEND_PORT=5001
```

### `run.sh` update
Start Flask on 5001 instead of FastAPI uvicorn.

### Cleanup
- Remove old FastAPI `backend/main.py`, `backend/api/` FastAPI routes
- Remove old React components that don't fit new workflow (survey-specific code)

---

## Implementation Order

```
1. requirements.txt + Flask scaffold           (30 min)
2. Utils: llm_client, file_parser, logger      (45 min)
3. Zep services + graph services               (2 h)
4. Graph blueprint (routes)                    (1 h)
5. OASIS services                              (2 h)
6. Simulation blueprint                        (1 h)
7. Report agent + report blueprint             (1.5 h)
8. Backend smoke test                          (30 min)
9. Frontend: Router + Home                     (1 h)
10. GraphPanel D3 component                    (3 h)
11. Step1–2 components + MainView              (2 h)
12. Simulation views                           (1.5 h)
13. Report + Interaction views                 (1 h)
14. End-to-end integration test                (1 h)
```

---

## Risks

| Risk | Mitigation |
|------|-----------|
| Python < 3.11 | Check version first; use pyenv if needed |
| OASIS subprocess complexity | Start with mock runner, wire real OASIS after UI works |
| Zep free tier rate limits | Add retry logic, cache entity reads |
| D3 + React lifecycle | Strict useEffect cleanup; use useRef for SVG |
| Moonshot model name differences | Config-driven model names, easy to swap |

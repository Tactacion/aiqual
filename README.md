# AIqual

Takes a few documents and a short "what to simulate" requirement, builds a knowledge graph of the people and organisations in them, gives each one an LLM-written persona for a simulated Twitter and Reddit discussion, and writes a report by questioning that graph. The backend is a fork of MiroFish (reference copy in `mirofish-ref/`) pointed at Moonshot AI for the LLM, with Zep Cloud for the graph and a React UI in place of upstream's Vue one.

![Overview: documents and a requirement go in through the React UI, the Flask backend's three blueprints call the Moonshot API and Zep Cloud, spawn an OASIS script and keep all state as files on disk](docs/figures/overview.svg)

*Figure 1 - who talks to whom: every API call from the UI goes to Flask, which calls Moonshot and Zep and keeps its state as plain files. The OASIS run scripts it spawns from `backend/scripts/` are not in `backend/` (upstream's copies are in `mirofish-ref/backend/scripts/`).*

## Setup & Run

```
./run.sh
```

The first run finds no `.env`, copies `.env.example` to `.env` and stops. Put `MOONSHOT_API_KEY` and `ZEP_API_KEY` in it and run again. The script then creates `backend/.venv`, installs `backend/requirements.txt`, runs `npm install` in `frontend/` and starts both servers. Ctrl+C stops both.

Backend is on localhost:5001. The UI is on localhost:3000 (`run.sh` prints 5173, but `vite.config.js` sets 3000).

The same thing by hand, in two terminals:

```
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python run.py
```

```
cd frontend
npm install
npm run dev
```

Backend settings, read from `.env` in the repo root:

- `MOONSHOT_API_KEY`, `ZEP_API_KEY` - required, `run.py` prints what is missing and exits
- `MOONSHOT_BASE_URL` (default `https://api.moonshot.cn/v1`), `MOONSHOT_MODEL` (default `moonshot-v1-8k`) - handed to the OpenAI SDK client
- `BACKEND_PORT` (default 5001), `FLASK_HOST` (default `0.0.0.0`), `FLASK_DEBUG` (default `True`)

The UI calls `http://localhost:5001` unless `VITE_API_BASE_URL` is set for Vite.

Sample data without calling any API:

```
python seed_demo.py
```

This writes a finished project, simulation and report under `data/` (`proj_demo_aiqual`, `sim_demo_aiqual`, `report_demo_aiqual`). The content is written by the script, not produced by a run, and that includes the numbers in the sample report. The hints it prints at the end use port 3003 and `/api/graph/projects/<id>`. The UI is on 3000 and the project route is `/api/graph/project/<id>`.

The commands come from `run.sh`, `backend/requirements.txt`, `frontend/package.json` and `seed_demo.py`. None of them were re-run for this write-up, and the simulation step cannot start from this tree as it is (see Issues & Special Notes).

## How It Works

Five steps, each one or two Flask endpoints. The slow ones (graph build, agent setup, report) run in a background thread and hand back a `task_id`. The UI polls the graph build and the agent setup every 2-3 s. Each step leaves its results on disk or in Zep, so the next step only needs an id.

### 1. Ontology - `POST /api/graph/ontology/generate`

- multipart body with `files` and `simulation_requirement` - `.pdf`, `.md`, `.markdown` and `.txt` only, 50 MB per request
- PDFs go through PyMuPDF. Text files are decoded as UTF-8 first, then with `charset_normalizer`, then `chardet`
- one LLM call on the first 50,000 characters asks for exactly 10 entity types (8 specific ones plus `Person` and `Organization` as catch-alls) and 6-10 relation types
- `_validate_and_process()` adds the two catch-alls if the LLM left them out and cuts both lists to 10 (the code comment gives Zep's limit of 10 custom types as the reason)
- saved as `data/uploads/projects/<project_id>/project.json`, next to `extracted_text.txt` and a `files/` folder with the uploads. The call is synchronous and returns the `project_id`

### 2. Graph build - `POST /api/graph/build`

- takes the `project_id`, returns a `task_id`. Progress is at `GET /api/graph/task/<task_id>`
- the text is cut into 500-character chunks with 50 overlap, at a sentence end when there is one past the first 30% of the chunk
- creates a Zep graph called `mirofish_<16 hex>`, registers the ontology as pydantic classes built at run time, and adds the chunks as episodes in batches of 3 with a 1 s pause
- then asks Zep about every episode every 3 s until all are processed, and stops waiting after 600 s
- `GET /api/graph/data/<graph_id>` returns the nodes and edges (fetched 100 per page, nodes capped at 2000) for the D3 force layout in `GraphPanel.jsx`

### 3. Agents and config - `POST /api/simulation/create`, `POST /api/simulation/prepare`

- `create` only writes `state.json` for a new `sim_<12 hex>`. `prepare` does the work in a background thread, with progress at `POST /api/simulation/prepare/status`
- a graph node becomes an agent if it has a label other than `Entity` and `Node`
- persona per agent - the prompt gets the node's attributes, its edges and neighbours, and two Zep searches (30 edges, 20 nodes). The LLM returns `bio`, `persona`, `age`, `gender`, `mbti`, `country`, `profession` and `interested_topics`
- 3 tries per persona, then a rule-based one by entity type. `parallel_profile_count` personas are generated at a time (5 by default, the UI slider starts at 3)
- written as `reddit_profiles.json` and `twitter_profiles.csv` (`user_id, name, username, user_char, description`). The Reddit JSON file is rewritten after every finished persona
- the config comes from separate LLM calls: time (total hours, minutes per round, busy and quiet hours), events (hot topics, initial posts and who posts them), then per-agent activity in batches of 15. If the time call fails it falls back to 72 h and 60 min rounds. The result is `simulation_config.json`

### 4. Simulation run - `POST /api/simulation/start`

![How a simulation run is driven: Flask spawns the OASIS script, then the two processes only exchange files in the simulation folder - action logs read every 2 s, interview commands and responses](docs/figures/simulation-run.svg)

*Figure 2 - after the spawn the two processes share no socket or pipe, only files in `backend/uploads/simulations/<simulation_id>/`. The script side is drawn from what `SimulationRunner` and `simulation_ipc.py` read and write, and the Zep write-back only runs when the start request sets `enable_graph_memory_update`.*

- rounds = `total_simulation_hours * 60 / minutes_per_round`, capped by `max_rounds` from the request (the UI slider goes 1-50, default 10)
- `SimulationRunner.start_simulation()` picks `run_parallel_simulation.py`, `run_twitter_simulation.py` or `run_reddit_simulation.py` from `backend/scripts/` and starts it with the simulation folder as working directory. Its output goes to `simulation.log`
- a monitor thread reads the new lines of `twitter/actions.jsonl` and `reddit/actions.jsonl` every 2 s. A line is either an agent action (`agent_id`, `agent_name`, `action_type`, `action_args`, `round`) or an event (`round_end`, `simulation_end`)
- status, round counters and the last 50 actions go to `run_state.json`. The UI polls `/run-status` every 2 s and `/run-status/detail` every 3 s
- interviews (`/interview`, `/interview/batch`, `/interview/all`) write a command file and wait for the response file, with 60 s, 120 s and 180 s timeouts. They only work while `env_status.json` in the folder says `alive`
- with `enable_graph_memory_update` in the start request, every action except `DO_NOTHING` becomes a sentence and is sent to Zep in batches of 5 per platform

### 5. Report and chat - `POST /api/report/generate`, `POST /api/report/chat`

- `generate` returns a `report_id` and a `task_id` right away. The agent first asks the LLM for an outline of 2-5 sections, given graph statistics and up to 10 sample facts
- each section is a ReACT loop of up to 5 LLM turns. A turn is either one `<tool_call>` or a `Final Answer:`. A final answer is refused until 3 tool calls were made, and after the 5th turn the agent is told to write the section with what it has
- four tools - `insight_forge` (the LLM splits the question into up to 5 sub-questions, each is searched in Zep, then the entities on the matching edges are fetched), `panorama_search` (every node and edge, expired facts included, ranked by keyword match), `quick_search` (one Zep search, with a local keyword match as fallback) and `interview_agents` (asks agents of a live simulation through the command files)
- sections land in `data/uploads/reports/<report_id>/` as `section_NN.md` when they finish and are joined into `full_report.md`. `agent_log.jsonl` in the same folder records every step and `console_log.txt` the log lines
- `chat` puts the first 15,000 characters of the report into the system prompt, keeps the last 10 messages and allows 2 tool calls

## What's In The Repo

- `run.sh` - one-command start (venv, pip, npm, both servers)
- `backend/run.py` - Flask entry point, checks both API keys before it starts
- `backend/app/api/` - three blueprints, 59 routes: `graph.py` (10), `simulation.py` (31), `report.py` (18)
- `backend/app/services/` - the pipeline itself: ontology, graph builder, Zep readers and search tools, persona and config generators, simulation manager, runner and IPC, report agent
- `backend/app/models/` - `ProjectManager` (JSON files) and `TaskManager` (in memory)
- `backend/app/utils/` - LLM client, file parser, retry helpers, Zep paging, logger (writes `backend/logs/<date>.log`)
- `frontend/src/App.jsx`, `views/` - the 6 routed pages. `components/GraphPanel.jsx` is the D3 graph, `Step1GraphBuild.jsx`, `Step2EnvSetup.jsx` and `Step3Simulation.jsx` are the step panels, `api.js` has the 22 axios wrappers
- `backend/main.py`, `frontend/src/components/*Screen.jsx`, `AnimatedStatCard.jsx`, `StepProgress.jsx` - the FastAPI app and the screens of the earlier survey simulator. `run.py` and `App.jsx` do not use them
- `seed_demo.py` - writes the sample project, simulation and report
- `data/demo.md` - short sample document to upload (electric vehicles and climate policy). `data/test_survey.csv` and `data/generate_test_csv.py` are a 50-row synthetic survey for the survey simulator (the upload here takes no CSV)
- `mirofish-ref/` - reference copy of upstream MiroFish with its own READMEs and `LICENSE`: the Vue frontend and the backend, including the `backend/scripts/` runners. Nothing imports it at run time
- `PLAN.md` - the porting plan this layout follows
- `CLAUDE.md`, `.claude/`, `.claude-flow/`, `.agents/`, `skills/`, `.mcp.json`, `skills-lock.json` - configuration for AI coding agents, not part of the app

The backend follows `mirofish-ref/backend`. What this fork changes is `config.py` (Moonshot variables, data folders), `utils/llm_client.py` (temperature handling), `__init__.py` and `run.py` (English log lines, `BACKEND_PORT`), and `max_tokens` raised from 4096 to 16000 in three calls.

## Optimizations Implemented (marked in code with opt: comments)

- `backend/app/services/zep_entity_reader.py` `filter_defined_entities()` - edges are indexed by endpoint uuid once before the entity loop - it was scanning the full edge list for every entity (O(N*E) -> O(N+E)). Same entities, same edge and neighbour order. It runs on `/prepare`, `/generate-profiles` and the `/entities` routes

## Optimizations Worth Doing Next (not done here)

- `backend/app/api/simulation.py` `get_run_status_detail()` calls `get_all_actions()` 4 times per request (all, twitter, reddit, current round), so each `actions.jsonl` is parsed 3 times, and it returns the whole history. `Step3Simulation.jsx` polls it every 3 s and drops what it has already seen. Reading each file once and splitting by platform and round in memory makes it 1 parse per file per poll. A per-file byte position from the client, like the ones `_monitor_simulation()` keeps, would make a poll O(new actions) instead of O(all actions). Not done because the four lists would then come from one snapshot instead of four reads of a growing file, and the byte position changes the API.
- `backend/app/services/report_agent.py` `ReportManager.get_report_by_simulation()` opens every report folder and parses its `meta.json` until one matches, O(reports) file reads. It runs on `/generate`, `/generate/status`, `/check/<simulation_id>`, `/by-simulation/<simulation_id>` and on every chat message. A small `simulation_id -> report_id` index written by `save_report()` makes it O(1). Not done because the index has to stay right when folders are deleted by hand, and with several reports per simulation the winner is `os.listdir()` order today.
- `backend/app/services/zep_tools.py` `insight_forge()` makes one `graph.node.get` round trip per related entity, one after another, each with up to 3 tries. A thread pool (the pattern `OasisProfileGenerator._search_zep_for_entity()` already uses) brings the wall time from the sum of the calls to roughly the slowest one. The catch is Zep's rate limit, and `entity_insights` would come back in completion order unless it is re-sorted.
- `backend/app/services/zep_tools.py` `get_simulation_context()` pages through every node twice (once inside `get_graph_statistics()`, once directly) plus every edge. Passing the node list along saves one full listing per report outline. Not done because it removes a network call and its log lines, so it is not strictly the same behaviour.
- `frontend/src/components/GraphPanel.jsx` tick handler: on every force-simulation tick each edge label background runs `linkLabels.filter(ld => ld === d)` and `getBBox()`, O(E^2) plus E layout reads per tick. Keeping a reference to each label's text node and measuring it once (the text never changes) makes a tick O(E). The graph is also rebuilt from scratch on every `graphData` change, and `MainView.jsx` refreshes it every 10 s, so the layout restarts each time. It is JSX, so it could not be syntax-checked here and needs a browser to verify.
- `frontend/src/api.js` `requestWithRetry()` gives every call 3 tries, including POSTs that create things (`/api/graph/ontology/generate`, `/api/simulation/create`, `/api/report/generate`) and 4xx answers. A timeout on ontology generation uploads the files again, creates a second project and pays for a second LLM call. Retrying only GETs, and only on network errors or 5xx, removes that. Not done because it changes behaviour.

## Issues & Special Notes

These come from reading the code, not from running it.

- needs a Moonshot key and a Zep Cloud key - `run.py` exits unless both are set. The knowledge graph itself lives in the Zep account, not on disk
- the simulation step cannot start from this tree - `SimulationRunner` looks for its run scripts in `backend/scripts/`, which is not there, so `/api/simulation/start` answers 400. The scripts are in `mirofish-ref/backend/scripts/`. Upstream's `requirements.txt` also lists `camel-oasis==0.2.5` and `camel-ai==0.2.78`, and `backend/requirements.txt` does not
- simulations are kept in two places - `SimulationManager`, `SimulationRunner` and the interview tool use `backend/uploads/simulations/`, while `config.py` points `OASIS_SIMULATION_DATA_DIR` at `data/simulations/`. `/profiles/realtime`, `/config/realtime` and the "already prepared" check in `/prepare` and `/prepare/status` read that second folder, so they do not see the files `prepare` writes. `.gitignore` covers the `data/` folders but not `backend/uploads/`
- the React pages and the API disagree in a few places (when the graph build is sent, project status names, chat and report field names), so the UI can stop partway. The endpoints under How It Works can also be called directly, in that order
- `seed_demo.py` puts its project and report where the backend looks for them, but its simulation goes to `data/simulations/`, so `GET /api/simulation/sim_demo_aiqual` answers 404
- simulated actions only reach the report agent through Zep - `enable_graph_memory_update` is off by default and the UI does not send it. Without it the agent works from the document graph plus whatever `interview_agents` gets from a live run
- prompts, log lines and API error strings are in Chinese (as in upstream). The persona prompts ask for Chinese output and the activity schedule assumes Beijing-time habits (peak hours 19-22), whatever the documents are about
- dev setup - `FLASK_DEBUG` defaults to `True`, the server binds `0.0.0.0`, CORS allows any origin on `/api/*` and error responses include the traceback. Task progress is kept in memory, so a backend restart forgets every `task_id` (projects, simulations and reports stay on disk)

## Requirements

- Python 3 with `venv` (`run.sh` calls `python3 -m venv`). `PLAN.md` asks for 3.11 or 3.12 because of OASIS
- Node.js and npm - `frontend/package.json` pins no engine version. React 19, Vite 8, Tailwind 4, D3 7, axios, react-router-dom 7
- a Moonshot AI API key and a Zep Cloud API key
- backend packages from `backend/requirements.txt`: `flask`, `flask-cors`, `openai`, `zep-cloud==3.13.0`, `PyMuPDF`, `charset-normalizer`, `chardet`, `python-dotenv`, `pydantic`
- not in it: `fastapi` (only `backend/main.py` imports it) and the OASIS packages the run scripts need

Right now the backend is the MiroFish pipeline running on Moonshot and Zep, with the ontology, graph, agent setup, report and chat steps in place. The simulation step needs the OASIS run scripts and packages in `backend/`, and the React pages cover all five steps, with a few places where they and the API disagree.

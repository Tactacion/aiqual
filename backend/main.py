"""
AIqual — Synthetic Survey Simulator
Inspired by MiroFish's multi-agent swarm intelligence architecture.

Core pipeline:
  CSV Upload -> Persona Extraction (LLM) -> Parallel Agent Simulation -> Aggregation -> Results
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import register_routers

app = FastAPI(title="AIqual — Synthetic Survey Simulator")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

register_routers(app)

#!/bin/bash
# AIqual — One-command startup
# Usage: ./run.sh

set -e

echo "AIqual — Social Media Simulation Platform"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Check for .env
if [ ! -f .env ]; then
  echo "No .env file found. Creating from template..."
  cp .env.example .env
  echo "Edit .env and add your MOONSHOT_API_KEY and ZEP_API_KEY"
  exit 1
fi

# Install backend deps
echo ""
echo "Setting up Python backend..."
cd backend
if [ ! -d ".venv" ]; then
  python3 -m venv .venv
fi
source .venv/bin/activate
pip install -r requirements.txt -q
cd ..

# Install frontend deps
echo "Setting up React frontend..."
cd frontend
npm install --silent 2>/dev/null
cd ..

# Start both servers
echo ""
echo "Starting servers..."
echo "  Backend:  http://localhost:5001"
echo "  Frontend: http://localhost:5173"
echo ""

# Run backend (Flask)
cd backend
source .venv/bin/activate
python run.py &
BACKEND_PID=$!
cd ..

# Run frontend (Vite)
cd frontend
npm run dev &
FRONTEND_PID=$!
cd ..

# Cleanup on exit
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" SIGINT SIGTERM

echo "Both servers running. Press Ctrl+C to stop."
wait

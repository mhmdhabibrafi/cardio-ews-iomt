@echo off
echo ====================================================
echo Starting Cardio-EWS Full Stack System (Local Mode)
echo IoMT Research Prototype
echo ====================================================

echo 1. Starting Python Signal Processing Service (Port 8001)...
start "Cardio Signal Service" py -3 -m uvicorn main:app --app-dir services/signal-service --port 8001

echo 2. Starting Backend Fastify API (Port 4000)...
start "Cardio Backend API" cmd /k "pnpm --filter @cardio-ews/api run dev"

echo 3. Starting Python IoMT Medical Simulator...
start "Cardio Simulator" py -3 services/simulator/main.py

echo 4. Starting Next.js Clinical Dashboard (Port 3000)...
start "Cardio Web Dashboard" cmd /k "pnpm --filter @cardio-ews/dashboard run dev"

echo ====================================================
echo All services launching in separate terminal windows.
echo Dashboard: http://localhost:3000
echo API Docs:  http://localhost:4000/docs
echo ====================================================
pause

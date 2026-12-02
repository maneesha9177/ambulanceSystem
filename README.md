# SMARTCARE

SMARTCARE is a research and demonstration interface for an emergency-care Digital Twin. All patient and ambulance information in this project is fictional and simulated. It is not a diagnostic medical device and does not provide treatment recommendations.

## Current implementation

- React/TypeScript frontend with the existing dashboard, role views, and Three.js ambulance scene.
- FastAPI service exposing a validated synthetic snapshot, simulation controls, and a revisioned WebSocket stream for AMB-001 / P-001.
- The backend is the authoritative source for the 19-stage journey and stage elapsed time; the WebSocket snapshot drives the UI and 3D animation while connected.
- Frontend requests the initial snapshot, mirrors newer snapshots, rejects malformed or stale revisions, and displays backend connection state. Local stage playback remains available when the backend is offline.
- The visible vital cards, ECG view, and 3D monitor use the same frontend vital values.
- Three.js initializes once per canvas mount. Patient loading, the illustrative body-scan animation, sequential equipment activation, monitor power-on, and ECG activation are sequenced from the authoritative stage.
- Fictional patient intake can be edited in the UI and synchronized through `PATCH /api/twins/AMB-001/patient`; edits are held in backend memory for the active run, or clearly labeled as browser-local when the API is offline.
- The body-scan simulation completes before sensor activation starts. Scan visuals are illustrative only and are not medical imaging or diagnostic results.
- Backend snapshots are broadcast at 5 Hz. NORMAL, CARDIAC, RESPIRATORY, TRAUMA, and RECOVERY scenario profiles are available with illustrative synthetic values.
- Doctor advice, ambulance-nurse observations, and acknowledgements use shared, in-memory coordination endpoints under `/api/twins/AMB-001/coordination`. Hospital notification, preparation, arrival, and handover status derive from the existing simulation stage; the team preparation action is separately stored for the active run.
- Scenario flags are shared from the simulation state to the doctor and ambulance-nurse views. A deterministic educational analysis summary is labeled as simulated and is not a diagnosis.
- Up to 120 recent simulated vital samples are retained in frontend memory. The report view and downloadable report include vitals history, scan/analysis status, scenario flags, consultation messages, and hospital workflow status where available.
- The final journey stages animate the existing Three.js ambulance toward the illustrative hospital bay, reveal a receiving nurse figure, and show stretcher extension and patient handover. This is a scene animation, not a physical transport integration.
- Backend state is in memory. Authentication, persistence, MQTT, Docker, and the full scenario engine are not implemented yet.
- The demo asks for a display name and uses it in the dashboard/sidebar. It stays in frontend memory for the session and is not sent to or stored by the backend.
- Drag the ambulance scene to orbit the camera; scroll to zoom. Orbiting works with mouse, pen, and touch.

The schema v2 snapshot includes `currentStage` and `stageElapsedSeconds`. The `POST /api/simulation/stage` endpoint supports selecting a journey stage for timeline inspection; starting or resetting a simulation clears any manually selected stage.

All names, patient information, vital readings, alerts, scan graphics, communications, routes, and hospital statuses are demonstration data. Do not enter real patient information. Workflow messages are reset with the backend process and are scoped to the current simulation run.

## Run locally

Use one PowerShell window for the API:

```powershell
python -m pip install -r backend/requirements.txt
npm run api
```

Use a second window for the frontend:

```powershell
npm ci
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The frontend uses `http://127.0.0.1:8000` and `ws://127.0.0.1:8000` by default. Override these with `.env.local` values based on [.env.example](./.env.example). Backend CORS/WebSocket origins can be configured using [backend/.env.example](./backend/.env.example).

## GitHub Pages demo

Pushing to `main` deploys the frontend to `https://maneesha9177.github.io/ambulanceSystem/`. The hosted site is a static demo; shared API workflows, SQLite persistence, and WebSocket updates require a separately hosted backend. GitHub Pages does not host the FastAPI service. Doctor/ambulance messages remain interactive in browser-only demo mode, but are not saved to a shared database or delivered to a vehicle until a backend is configured.

The role picker only changes the demo presentation; it is not authentication or authorization. When the backend is unavailable, the UI reports **BACKEND OFFLINE** and local demo controls remain available; it does not report a successful live connection. The app labels generated readings as simulated.

## Checks

```powershell
npm run build
npm run lint
npm run test:backend
```

The Python service dependencies are listed in [backend/requirements.txt](./backend/requirements.txt). The Python version available during initial implementation was 3.14; the recommended supported runtime for future validation remains Python 3.12.

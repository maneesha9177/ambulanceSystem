import React, { Suspense, lazy, useEffect } from 'react';
import './App.css';
import { DigitalTwinProvider, useDigitalTwin } from './context/DigitalTwinContext';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { useCoordination } from './hooks/useSharedWorkflow';
import { DigitalTwinPage } from './pages/DigitalTwinPage';
import { LoginPage } from './pages/LoginPage';

const MonitorPage = lazy(() => import('./pages/MonitorPage').then((m) => ({ default: m.MonitorPage })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const TrackingPage = lazy(() => import('./pages/TrackingPage').then((m) => ({ default: m.TrackingPage })));
const PatientPage = lazy(() => import('./pages/PatientPage').then((m) => ({ default: m.PatientPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const DoctorPage = lazy(() => import('./pages/DoctorPage').then((m) => ({ default: m.DoctorPage })));
const HospitalPage = lazy(() => import('./pages/HospitalPage').then((m) => ({ default: m.HospitalPage })));
const ParamedicPage = lazy(() => import('./pages/ParamedicPage').then((m) => ({ default: m.ParamedicPage })));
const SimulationPage = lazy(() => import('./pages/SimulationPage').then((m) => ({ default: m.SimulationPage })));
const SystemDiagnosticsPage = lazy(() => import('./pages/SystemDiagnosticsPage').then((m) => ({ default: m.SystemDiagnosticsPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));

const MainShell: React.FC = () => {
  const { activeView, setActiveView, state, pauseSimulation } = useDigitalTwin();
  const { messages, status: coordinationStatus } = useCoordination();

  const hasDoctorPlan = messages.some((message) => message.kind === 'DOCTOR_ADVICE');
  const doctorReviewStageReached =
    state.currentStage === 'DOCTOR_ALERTED' ||
    state.currentStage === 'HOSPITAL_PREPARING' ||
    state.currentStage === 'AMBULANCE_EN_ROUTE' ||
    state.currentStage === 'HOSPITAL_ARRIVAL' ||
    state.currentStage === 'PATIENT_HANDOVER' ||
    state.currentStage === 'COMPLETED';
  const awaitingDoctorPlan =
    doctorReviewStageReached &&
    state.reportState.status === 'READY' &&
    !hasDoctorPlan &&
    coordinationStatus === 'CONNECTED';

  useEffect(() => {
    if (awaitingDoctorPlan && state.playbackState === 'PLAYING') {
      pauseSimulation();
    }
  }, [awaitingDoctorPlan, pauseSimulation, state.playbackState]);

  const renderViewContent = () => {
    switch (activeView) {
      case 'digitaltwin':
      case 'video':
        return <DigitalTwinPage />;
      case 'monitor':
        return <MonitorPage />;
      case 'reports':
        return <ReportsPage />;
      case 'tracking':
        return <TrackingPage />;
      case 'patient':
        return <PatientPage />;
      case 'dashboard':
        return <DashboardPage />;
      case 'doctor':
        return <DoctorPage />;
      case 'hospital':
        return <HospitalPage />;
      case 'ambulance':
        return <ParamedicPage />;
      case 'simulation':
        return <SimulationPage />;
      case 'diagnostics':
        return <SystemDiagnosticsPage />;
      case 'about':
        return <AboutPage />;
      default:
        return <DigitalTwinPage />;
    }
  };

  return (
    <div className="app-container">
      <Sidebar activeView={activeView} setActiveView={setActiveView} />

      <div className="main-content">
        <TopBar />
        <main className="page-body">
          <Suspense fallback={<div style={{ padding: '24px', color: '#475569' }}>Loading view…</div>}>
            {renderViewContent()}
          </Suspense>
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <DigitalTwinProvider>
      <AppEntry />
    </DigitalTwinProvider>
  );
}

function AppEntry() {
  const [entered, setEntered] = React.useState(
    () => window.sessionStorage.getItem('smartcare-demo-entered') === 'true',
  );

  if (!entered) {
    return (
      <LoginPage
        onEnterDemo={() => {
          window.sessionStorage.setItem('smartcare-demo-entered', 'true');
          setEntered(true);
        }}
      />
    );
  }

  return <MainShell />;
}

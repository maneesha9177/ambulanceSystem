import { useCallback, useEffect, useRef, useState } from 'react';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.PROD ? '' : 'http://127.0.0.1:8000')
).replace(/\/$/, '');
const TWIN_PATH = '/api/twins/AMB-001';

export type WorkflowRole = 'DOCTOR' | 'PARAMEDIC';

export interface DoctorAdviceDraft {
  clinicalObservations: string;
  conditionAssessment: string;
  simulatedAdvice: string;
  immediateCareInstructions: string;
  consultationNotes: string;
}

export interface CoordinationMessage {
  id: string;
  runId: string;
  kind: 'DOCTOR_ADVICE' | 'NURSE_OBSERVATION';
  senderRole: WorkflowRole;
  recipientRole: WorkflowRole;
  clinicalObservations: string | null;
  conditionAssessment: string | null;
  simulatedAdvice: string | null;
  immediateCareInstructions: string | null;
  consultationNotes: string | null;
  content: string | null;
  status: 'SENT' | 'ACKNOWLEDGED';
  createdAt: string;
  acknowledgedAt: string | null;
  acknowledgedBy: WorkflowRole | null;
}

type CoordinationStatus = 'LOADING' | 'CONNECTED' | 'LOCAL';

const LOCAL_COORDINATION_EVENT = 'smartcare:local-coordination';
const LOCAL_RUN_ID = 'local-browser-demo';
let localCoordinationMessages: CoordinationMessage[] = [];
let localMessageSequence = 0;

const createLocalMessage = (
  fields: Omit<CoordinationMessage, 'id' | 'runId' | 'status' | 'createdAt' | 'acknowledgedAt' | 'acknowledgedBy'>,
): CoordinationMessage => ({
  ...fields,
  id: `local-${Date.now()}-${++localMessageSequence}`,
  runId: LOCAL_RUN_ID,
  status: 'SENT',
  createdAt: new Date().toISOString(),
  acknowledgedAt: null,
  acknowledgedBy: null,
});

const publishLocalMessages = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(LOCAL_COORDINATION_EVENT));
  }
};

const addLocalMessage = (message: CoordinationMessage) => {
  localCoordinationMessages = [message, ...localCoordinationMessages];
  publishLocalMessages();
  return message;
};

export const clearLocalCoordinationMessages = () => {
  localCoordinationMessages = [];
  publishLocalMessages();
};

interface CoordinationSnapshot {
  runId: string;
  revision: number;
  messages: CoordinationMessage[];
}

export interface HospitalWorkflowSnapshot {
  runId: string;
  currentStage: string;
  notificationStatus: 'WAITING' | 'RECEIVED';
  teamStatus: 'STANDBY' | 'PREPARING' | 'READY';
  preparedAt: string | null;
  arrivalStatus: 'NOT_STARTED' | 'EN_ROUTE' | 'ARRIVED' | 'HANDOVER_COMPLETE';
}

export interface NotificationRecord {
  id: string;
  runId: string;
  category: string;
  title: string;
  message: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL' | string;
  read: boolean;
  createdAt: string;
}

export interface NotificationFeedSnapshot {
  unreadCount: number;
  notifications: NotificationRecord[];
}

export interface ReportRecord {
  id: string;
  runId: string;
  patientId: string;
  patientName: string;
  scenario: string;
  triageStatus: string;
  scanCoverage: string;
  aiAssessment: string;
  findings: string[];
  heartRate: number;
  spo2: number;
  bp: string;
  temperature: number;
  respiratoryRate: number;
  recommendation: string;
  doctorAcknowledged: boolean;
  hospitalTransmitted: boolean;
  createdAt: string;
}

export interface DatabaseStats {
  engine: string;
  dbPath: string;
  patients: number;
  messages: number;
  notifications: number;
  unreadNotifications: number;
  reports: number;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error('Backend is not configured. This static demo runs in local simulation mode.');
  }
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  if (!response.ok) {
    throw new Error(`Backend request failed (${response.status}).`);
  }
  return response.json() as Promise<T>;
}

export async function postNotificationToDb(payload: {
  category: string;
  title: string;
  message: string;
  severity?: 'INFO' | 'WARNING' | 'CRITICAL';
  eventKey?: string;
}): Promise<NotificationRecord> {
  return requestJson<NotificationRecord>(`${TWIN_PATH}/notifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      category: payload.category,
      title: payload.title,
      message: payload.message,
      severity: payload.severity ?? 'INFO',
      eventKey: payload.eventKey ?? null,
    }),
  });
}

export async function saveClinicalReportToDb(payload: {
  patientId: string;
  patientName: string;
  scenario: string;
  triageStatus: string;
  scanCoverage?: string;
  aiAssessment?: string;
  findings?: string[];
  heartRate: number;
  spo2: number;
  bp: string;
  temperature: number;
  respiratoryRate: number;
  recommendation: string;
  doctorAcknowledged?: boolean;
  hospitalTransmitted?: boolean;
}): Promise<ReportRecord> {
  return requestJson<ReportRecord>(`${TWIN_PATH}/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...payload,
      scanCoverage: payload.scanCoverage ?? 'Chest, abdomen and anatomical visualization',
      aiAssessment: payload.aiAssessment ?? 'SIMULATED',
      findings: payload.findings ?? [],
      doctorAcknowledged: payload.doctorAcknowledged ?? false,
      hospitalTransmitted: payload.hospitalTransmitted ?? false,
    }),
  });
}

export async function triggerHospitalEntryToDb(): Promise<{
  workflow: HospitalWorkflowSnapshot;
  notification: NotificationRecord;
}> {
  return requestJson<{ workflow: HospitalWorkflowSnapshot; notification: NotificationRecord }>(
    `${TWIN_PATH}/hospital-workflow/notify-entry`,
    { method: 'POST' },
  );
}

export function useCoordination() {
  const [messages, setMessages] = useState<CoordinationMessage[]>(() => [...localCoordinationMessages]);
  const [status, setStatus] = useState<CoordinationStatus>(API_BASE_URL ? 'LOADING' : 'LOCAL');
  const [error, setError] = useState<string | null>(
    API_BASE_URL ? null : 'Backend URL is not configured for this static demo.',
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const revisionRef = useRef(-1);
  const runIdRef = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    if (!API_BASE_URL) {
      setStatus('LOCAL');
      setError('Backend URL is not configured for this static demo.');
      setMessages([...localCoordinationMessages]);
      return;
    }
    try {
      const snapshot = await requestJson<CoordinationSnapshot>(`${TWIN_PATH}/coordination?scope=all`);
      if (runIdRef.current !== snapshot.runId || snapshot.revision >= revisionRef.current) {
        runIdRef.current = snapshot.runId;
        revisionRef.current = snapshot.revision;
        setMessages(snapshot.messages);
      }
      setStatus('CONNECTED');
      setError(null);
    } catch (requestError) {
      setStatus('LOCAL');
      setError(requestError instanceof Error ? requestError.message : 'Workflow service is unavailable.');
      setMessages([...localCoordinationMessages]);
    }
  }, []);

  useEffect(() => {
    const syncLocalMessages = () => {
      if (status === 'LOCAL') {
        setMessages([...localCoordinationMessages]);
      }
    };
    window.addEventListener(LOCAL_COORDINATION_EVENT, syncLocalMessages);
    return () => window.removeEventListener(LOCAL_COORDINATION_EVENT, syncLocalMessages);
  }, [status]);

  useEffect(() => {
    if (!API_BASE_URL) return;
    let active = true;
    let loading = false;
    const load = async () => {
      if (loading || !active) return;
      loading = true;
      await refresh();
      loading = false;
    };
    void load();
    const intervalId = window.setInterval(() => {
      void load();
    }, 1200);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [refresh]);

  const runAction = useCallback(
    async (path: string, init: RequestInit, createLocal: () => CoordinationMessage) => {
      setIsSubmitting(true);
      setError(null);
      try {
        if (status === 'LOCAL') {
          const message = addLocalMessage(createLocal());
          setMessages([...localCoordinationMessages]);
          return message;
        }
        const message = await requestJson<CoordinationMessage>(path, init);
        setMessages((current) => [message, ...current.filter((item) => item.id !== message.id)]);
        return message;
      } catch (requestError) {
        const message = requestError instanceof Error ? requestError.message : 'The workflow action could not be completed.';
        setError(message);
        throw requestError;
      } finally {
        setIsSubmitting(false);
      }
    },
    [status],
  );

  const sendDoctorAdvice = useCallback(
    (draft: DoctorAdviceDraft) => runAction(
      `${TWIN_PATH}/coordination/advice`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      },
      () => createLocalMessage({
        kind: 'DOCTOR_ADVICE',
        senderRole: 'DOCTOR',
        recipientRole: 'PARAMEDIC',
        clinicalObservations: draft.clinicalObservations || null,
        conditionAssessment: draft.conditionAssessment,
        simulatedAdvice: draft.simulatedAdvice,
        immediateCareInstructions: draft.immediateCareInstructions,
        consultationNotes: draft.consultationNotes || null,
        content: null,
      }),
    ),
    [runAction],
  );

  const sendNurseObservation = useCallback(
    (content: string) => runAction(
      `${TWIN_PATH}/coordination/observations`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      },
      () => createLocalMessage({
        kind: 'NURSE_OBSERVATION',
        senderRole: 'PARAMEDIC',
        recipientRole: 'DOCTOR',
        clinicalObservations: null,
        conditionAssessment: null,
        simulatedAdvice: null,
        immediateCareInstructions: null,
        consultationNotes: null,
        content,
      }),
    ),
    [runAction],
  );

  const acknowledgeMessage = useCallback(
    (messageId: string, role: WorkflowRole) => {
      if (status === 'LOCAL') {
        const message = localCoordinationMessages.find((item) => item.id === messageId);
        if (!message) {
          return Promise.reject(new Error('Message is not available in this browser demo.'));
        }
        if (message.recipientRole !== role) {
          return Promise.reject(new Error('Only the message recipient can acknowledge it.'));
        }
        const updated: CoordinationMessage = {
          ...message,
          status: 'ACKNOWLEDGED',
          acknowledgedAt: new Date().toISOString(),
          acknowledgedBy: role,
        };
        localCoordinationMessages = localCoordinationMessages.map((item) => item.id === messageId ? updated : item);
        publishLocalMessages();
        return Promise.resolve(updated);
      }
      return runAction(`${TWIN_PATH}/coordination/messages/${encodeURIComponent(messageId)}/acknowledge`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      }, () => {
        throw new Error('Message acknowledgement requires the backend connection.');
      });
    },
    [runAction, status],
  );

  return {
    messages,
    status,
    error,
    isSubmitting,
    sendDoctorAdvice,
    sendNurseObservation,
    acknowledgeMessage,
    refresh,
  };
}

export function useHospitalWorkflow() {
  const [snapshot, setSnapshot] = useState<HospitalWorkflowSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setSnapshot(await requestJson<HospitalWorkflowSnapshot>(`${TWIN_PATH}/hospital-workflow`));
      setError(null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Hospital workflow service is unavailable.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!active) return;
      await refresh();
    };
    void load();
    const intervalId = window.setInterval(() => {
      void load();
    }, 1500);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [refresh]);

  const prepareTeam = useCallback(async () => {
    setIsPreparing(true);
    setError(null);
    try {
      const next = await requestJson<HospitalWorkflowSnapshot>(`${TWIN_PATH}/hospital-workflow/prepare`, {
        method: 'POST',
      });
      setSnapshot(next);
      return next;
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'The hospital team could not be prepared.';
      setError(message);
      throw requestError;
    } finally {
      setIsPreparing(false);
    }
  }, []);

  const notifyPatientEntered = useCallback(async () => {
    setIsPreparing(true);
    setError(null);
    try {
      const res = await triggerHospitalEntryToDb();
      setSnapshot(res.workflow);
      return res;
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Hospital entry notification failed.';
      setError(message);
      throw requestError;
    } finally {
      setIsPreparing(false);
    }
  }, []);

  return { snapshot, error, isPreparing, prepareTeam, notifyPatientEntered, refresh };
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [dbStats, setDbStats] = useState<DatabaseStats | null>(null);
  const [connected, setConnected] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [feed, stats] = await Promise.all([
        requestJson<NotificationFeedSnapshot>(`${TWIN_PATH}/notifications`),
        requestJson<DatabaseStats>(`${TWIN_PATH}/database/stats`),
      ]);
      setNotifications(feed.notifications);
      setUnreadCount(feed.unreadCount);
      setDbStats(stats);
      setConnected(true);
    } catch {
      setConnected(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!active) return;
      await refresh();
    };
    void load();
    const id = window.setInterval(() => {
      void load();
    }, 1500);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [refresh]);

  const markRead = useCallback(
    async (notificationId: string) => {
      await requestJson<NotificationRecord>(`${TWIN_PATH}/notifications/${encodeURIComponent(notificationId)}/read`, {
        method: 'PATCH',
      });
      await refresh();
    },
    [refresh],
  );

  const markAllRead = useCallback(async () => {
    await requestJson<{ ok: boolean }>(`${TWIN_PATH}/notifications/read-all`, {
      method: 'POST',
    });
    await refresh();
  }, [refresh]);

  return { notifications, unreadCount, dbStats, connected, markRead, markAllRead, refresh };
}

export function useReportsDb() {
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const refresh = useCallback(async () => {
    try {
      setReports(await requestJson<ReportRecord[]>(`${TWIN_PATH}/reports`));
    } catch {
      // Backend offline fallback
    }
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!active) return;
      await refresh();
    };
    void load();
    const id = window.setInterval(() => {
      void load();
    }, 3000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [refresh]);

  return { reports, refresh };
}

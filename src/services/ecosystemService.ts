import { TeacherAnalyticsSummary } from '../engine/analyticsEngine';
import {
  AssignmentSubmission,
  AuthUser,
  CustomScenario,
  IndustrySector,
  NegotiationCategory,
  NegotiationOutcome,
  NegotiationProposal,
  NegotiationSession,
  NegotiationStatus,
  ScenarioDifficulty,
  SimulationAssignment,
  SimulationSession,
} from '../types/simulation';
import { getAuthHeaders } from './databaseService';

// ============================================================================
// DEALMASTER API SERVICE
// ============================================================================
export async function fetchNegotiations(simulationSessionId: string): Promise<NegotiationSession[]> {
  try {
    const res = await fetch(
      `/api/negotiations?simulationSessionId=${encodeURIComponent(simulationSessionId)}`,
      { headers: getAuthHeaders() }
    );
    const data = await res.json();
    return res.ok && Array.isArray(data.negotiations) ? data.negotiations : [];
  } catch {
    return [];
  }
}

export async function startNegotiationSession(params: {
  simulationSessionId: string;
  category: NegotiationCategory;
  companyName: string;
}): Promise<{ ok: boolean; negotiation?: NegotiationSession; error?: string }> {
  const res = await fetch('/api/negotiations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  return res.ok && data.ok
    ? { ok: true, negotiation: data.negotiation }
    : { ok: false, error: data.error || 'Could not start negotiation.' };
}

export async function sendNegotiationTurn(params: {
  negotiationId: string;
  userMessage: string;
  proposal?: Omit<NegotiationProposal, 'id' | 'submittedAt'>;
  session: SimulationSession;
  forceDemoMode: boolean;
}): Promise<{
  ok: boolean;
  source?: 'gemini' | 'demo_fallback';
  negotiation?: NegotiationSession;
  error?: string;
}> {
  const res = await fetch(`/api/negotiations/${encodeURIComponent(params.negotiationId)}/message`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({
      userMessage: params.userMessage,
      proposal: params.proposal,
      forceDemoMode: params.forceDemoMode,
      simulationContext: {
        companyName: params.session.company.companyName,
        industry: params.session.company.industry,
        stage: params.session.company.stage,
        hoursRemaining: params.session.company.hoursRemaining,
        stabilityIndex: params.session.company.stabilityIndex,
        kpis: params.session.company.kpis.values,
      },
    }),
  });
  const data = await res.json();
  return res.ok && data.ok
    ? { ok: true, source: data.source, negotiation: data.negotiation }
    : { ok: false, error: data.error || 'Negotiation turn failed.' };
}

export async function concludeNegotiationSession(params: {
  negotiationId: string;
  status: Exclude<NegotiationStatus, 'active'>;
  agreementTerms: string;
  sessionSnapshot: SimulationSession;
  forceDemoMode: boolean;
}): Promise<{
  ok: boolean;
  negotiation?: NegotiationSession;
  outcome?: NegotiationOutcome;
  error?: string;
}> {
  const res = await fetch(`/api/negotiations/${encodeURIComponent(params.negotiationId)}/conclude`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({
      status: params.status,
      agreementTerms: params.agreementTerms,
      sessionSnapshot: params.sessionSnapshot,
      forceDemoMode: params.forceDemoMode,
    }),
  });
  const data = await res.json();
  return res.ok && data.ok
    ? { ok: true, negotiation: data.negotiation, outcome: data.outcome }
    : { ok: false, error: data.error || 'Could not conclude negotiation.' };
}

// ============================================================================
// SCENARIO STUDIO API SERVICE
// ============================================================================
export async function fetchScenarios(): Promise<CustomScenario[]> {
  try {
    const res = await fetch('/api/scenarios', { headers: getAuthHeaders() });
    const data = await res.json();
    return res.ok && Array.isArray(data.scenarios) ? data.scenarios : [];
  } catch {
    return [];
  }
}

export async function generateScenarioWithAI(params: {
  prompt: string;
  industry: IndustrySector;
  region: 'India' | 'International';
  difficulty: ScenarioDifficulty;
}): Promise<{ ok: boolean; scenario?: CustomScenario; error?: string }> {
  const res = await fetch('/api/scenarios/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  return res.ok && data.ok
    ? { ok: true, scenario: data.scenario }
    : { ok: false, error: data.error || 'AI scenario generation failed.' };
}

export async function regenerateScenarioSection(params: {
  scenarioId: string;
  section: 'background' | 'unexpectedDevelopments' | 'learningObjectives';
}): Promise<{ ok: boolean; scenario?: CustomScenario; error?: string }> {
  const res = await fetch(
    `/api/scenarios/${encodeURIComponent(params.scenarioId)}/regenerate-section`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ section: params.section }),
    }
  );
  const data = await res.json();
  return res.ok && data.ok
    ? { ok: true, scenario: data.scenario }
    : { ok: false, error: data.error || 'Section regeneration failed.' };
}

export async function saveScenario(
  scenario: CustomScenario
): Promise<{ ok: boolean; scenario?: CustomScenario; error?: string }> {
  const res = await fetch('/api/scenarios', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ scenario }),
  });
  const data = await res.json();
  return res.ok && data.ok
    ? { ok: true, scenario: data.scenario }
    : { ok: false, error: data.error || 'Could not save scenario.' };
}

export async function duplicateScenario(
  scenarioId: string
): Promise<{ ok: boolean; scenario?: CustomScenario; error?: string }> {
  const res = await fetch(`/api/scenarios/${encodeURIComponent(scenarioId)}/duplicate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
  });
  const data = await res.json();
  return res.ok && data.ok
    ? { ok: true, scenario: data.scenario }
    : { ok: false, error: data.error || 'Could not duplicate scenario.' };
}

export async function deleteDraftScenario(
  scenarioId: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch(`/api/scenarios/${encodeURIComponent(scenarioId)}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  const data = await res.json();
  return res.ok && data.ok ? { ok: true } : { ok: false, error: data.error || 'Delete failed.' };
}

export async function shareScenarioWithUser(
  scenarioId: string,
  userId: string
): Promise<{ ok: boolean; scenario?: CustomScenario; error?: string }> {
  const res = await fetch(`/api/scenarios/${encodeURIComponent(scenarioId)}/share`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ userId }),
  });
  const data = await res.json();
  return res.ok && data.ok
    ? { ok: true, scenario: data.scenario }
    : { ok: false, error: data.error || 'Share failed.' };
}

// ============================================================================
// TEACHER COMMAND CENTER & STUDENT ASSIGNMENTS API SERVICE
// ============================================================================
export async function fetchStudentAssignments(): Promise<{
  assignments: SimulationAssignment[];
  submissions: AssignmentSubmission[];
}> {
  try {
    const res = await fetch('/api/student/assignments', { headers: getAuthHeaders() });
    const data = await res.json();
    if (!res.ok || !data.ok) return { assignments: [], submissions: [] };
    return {
      assignments: data.assignments ?? [],
      submissions: data.submissions ?? [],
    };
  } catch {
    return { assignments: [], submissions: [] };
  }
}

export async function fetchTeacherRoster(): Promise<{
  ok: boolean;
  students: AuthUser[];
  educators: AuthUser[];
  teams: string[];
  error?: string;
}> {
  const res = await fetch('/api/teacher/roster', { headers: getAuthHeaders() });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    return { ok: false, students: [], educators: [], teams: [], error: data.error };
  }
  return {
    ok: true,
    students: data.students ?? [],
    educators: data.educators ?? [],
    teams: data.teams ?? [],
  };
}

export async function fetchTeacherOverview(): Promise<{
  ok: boolean;
  assignments: SimulationAssignment[];
  submissions: AssignmentSubmission[];
  analytics?: TeacherAnalyticsSummary;
  error?: string;
}> {
  const res = await fetch('/api/teacher/overview', { headers: getAuthHeaders() });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    return { ok: false, assignments: [], submissions: [], error: data.error };
  }
  return {
    ok: true,
    assignments: data.assignments ?? [],
    submissions: data.submissions ?? [],
    analytics: data.analytics,
  };
}

export async function createTeacherAssignment(params: {
  title: string;
  scenarioId: string;
  targetType: 'student' | 'team';
  assigneeIds: string[];
  difficulty: ScenarioDifficulty;
  deadline: string;
  instructions: string;
}): Promise<{ ok: boolean; assignment?: SimulationAssignment; error?: string }> {
  const res = await fetch('/api/teacher/assignments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  return res.ok && data.ok
    ? { ok: true, assignment: data.assignment }
    : { ok: false, error: data.error || 'Could not create assignment.' };
}

export async function evaluateStudentSubmission(params: {
  submissionId: string;
  teacherGrade: number;
  teacherEvaluationNote: string;
}): Promise<{ ok: boolean; submission?: AssignmentSubmission; error?: string }> {
  const res = await fetch(
    `/api/teacher/submissions/${encodeURIComponent(params.submissionId)}/evaluate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({
        teacherGrade: params.teacherGrade,
        teacherEvaluationNote: params.teacherEvaluationNote,
      }),
    }
  );
  const data = await res.json();
  return res.ok && data.ok
    ? { ok: true, submission: data.submission }
    : { ok: false, error: data.error || 'Could not save evaluation.' };
}

export async function requestStudentAICoaching(submissionId: string): Promise<{
  ok: boolean;
  coaching?: {
    headline: string;
    strengthsSummary: string;
    coachingFocus: string;
    recommendedGradeBand: string;
  };
  error?: string;
}> {
  const res = await fetch(
    `/api/teacher/submissions/${encodeURIComponent(submissionId)}/ai-coaching`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    }
  );
  const data = await res.json();
  return res.ok && data.ok
    ? { ok: true, coaching: data.coaching }
    : { ok: false, error: data.error || 'AI coaching unavailable.' };
}

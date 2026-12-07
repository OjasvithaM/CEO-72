import fs from 'fs';
import path from 'path';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { hashPassword, PublicUser, StoredUser, toPublicUser } from './auth';
import { getPresetLibraryScenarios } from '../src/data/scenarioPresets';
import {
  AssignmentSubmission,
  CustomScenario,
  NegotiationSession,
  SimulationAssignment,
  SimulationSession,
} from '../src/types/simulation';

export interface LocalStoreData {
  users: StoredUser[];
  scenarios: CustomScenario[];
  negotiations: NegotiationSession[];
  assignments: SimulationAssignment[];
  submissions: AssignmentSubmission[];
  simulationSessions: Record<string, { session: SimulationSession; ownerUserId?: string }>;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'ceo72-store.json');

export function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function isMissingSupabaseSchemaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = String((err as { code?: unknown }).code ?? '');
  const message = String((err as { message?: unknown }).message ?? '').toLowerCase();
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    message.includes('schema cache') ||
    message.includes('could not find the table') ||
    message.includes('does not exist')
  );
}

let cachedSchemaCheck: { checkedAt: number; ready: boolean } | null = null;

export async function checkSupabaseStatus(): Promise<{
  supabaseConfigured: boolean;
  supabaseSchemaReady: boolean;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { supabaseConfigured: false, supabaseSchemaReady: false };
  }
  const now = Date.now();
  if (cachedSchemaCheck && now - cachedSchemaCheck.checkedAt < 15000) {
    return { supabaseConfigured: true, supabaseSchemaReady: cachedSchemaCheck.ready };
  }
  try {
    const { error } = await supabase.from('simulation_sessions').select('id').limit(1);
    const ready = !error;
    cachedSchemaCheck = { checkedAt: now, ready };
    return { supabaseConfigured: true, supabaseSchemaReady: ready };
  } catch {
    cachedSchemaCheck = { checkedAt: now, ready: false };
    return { supabaseConfigured: true, supabaseSchemaReady: false };
  }
}

export function markSupabaseSchemaPending(): void {
  cachedSchemaCheck = { checkedAt: Date.now(), ready: false };
}

async function safeSupabaseExec(
  operation: () => PromiseLike<{ error: unknown }>
): Promise<void> {
  try {
    const { error } = await operation();
    if (error && isMissingSupabaseSchemaError(error)) {
      markSupabaseSchemaPending();
    }
  } catch (err) {
    if (isMissingSupabaseSchemaError(err)) {
      markSupabaseSchemaPending();
    }
  }
}

function buildSeedStoreData(): LocalStoreData {
  const now = new Date().toISOString();
  const users: StoredUser[] = [
    {
      id: 'user-student-1',
      email: 'student@ceo72.edu',
      name: 'Aarav Kulkarni',
      role: 'student',
      teamName: 'Cohort Alpha',
      passwordHash: hashPassword('ceo72-student'),
      createdAt: now,
    },
    {
      id: 'user-student-2',
      email: 'student2@ceo72.edu',
      name: 'Nandini Verma',
      role: 'student',
      teamName: 'Cohort Beta',
      passwordHash: hashPassword('ceo72-student'),
      createdAt: now,
    },
    {
      id: 'user-teacher-1',
      email: 'teacher@ceo72.edu',
      name: 'Prof. Raghavendra Nair',
      role: 'teacher',
      passwordHash: hashPassword('ceo72-teacher'),
      createdAt: now,
    },
    {
      id: 'user-admin-1',
      email: 'admin@ceo72.edu',
      name: 'Dr. Meenakshi Sundaram',
      role: 'admin',
      passwordHash: hashPassword('ceo72-admin'),
      createdAt: now,
    },
  ];

  const scenarios = getPresetLibraryScenarios();

  const assignments: SimulationAssignment[] = [
    {
      id: 'assign-bharatnext-101',
      title: 'Week 4 Executive Mandate: BharatNext Turnaround',
      scenarioId: 'bharatnext-retail',
      scenarioTitle: 'BharatNext Retail — AI Automation & Margin Turnaround',
      teacherId: 'user-teacher-1',
      teacherName: 'Prof. Raghavendra Nair',
      targetType: 'student',
      assigneeIds: ['user-student-1', 'user-student-2'],
      assigneeNames: ['Aarav Kulkarni', 'Nandini Verma'],
      difficulty: 'standard',
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      instructions:
        'Complete all 3 strategic stages inside CEO 72 and conduct at least one DealMaster stakeholder negotiation.',
      createdAt: now,
    },
  ];

  const submissions: AssignmentSubmission[] = [
    {
      id: 'sub-assign-bharatnext-101-user-student-1',
      assignmentId: 'assign-bharatnext-101',
      assignmentTitle: 'Week 4 Executive Mandate: BharatNext Turnaround',
      scenarioId: 'bharatnext-retail',
      scenarioTitle: 'BharatNext Retail — AI Automation & Margin Turnaround',
      studentId: 'user-student-1',
      studentName: 'Aarav Kulkarni',
      teamName: 'Cohort Alpha',
      simulationSessionId: 'seed-session-aarav',
      status: 'in_progress',
      hoursElapsed: 24,
      stabilityIndex: 55,
      overallScore: 68,
      readinessTier: 'Strategic Emerging',
      decisionsSummary: [
        {
          stage: 1,
          optionCode: 'B',
          title: 'Deploy Phased Co-Pilot AI with Store Reskilling Pact',
          hour: 24,
        },
      ],
      negotiationCount: 1,
      assessment: null,
      updatedAt: now,
    },
    {
      id: 'sub-assign-bharatnext-101-user-student-2',
      assignmentId: 'assign-bharatnext-101',
      assignmentTitle: 'Week 4 Executive Mandate: BharatNext Turnaround',
      scenarioId: 'bharatnext-retail',
      scenarioTitle: 'BharatNext Retail — AI Automation & Margin Turnaround',
      studentId: 'user-student-2',
      studentName: 'Nandini Verma',
      teamName: 'Cohort Beta',
      simulationSessionId: 'seed-session-nandini',
      status: 'completed',
      hoursElapsed: 72,
      stabilityIndex: 67,
      overallScore: 81,
      readinessTier: 'Board-Ready Executive',
      decisionsSummary: [
        {
          stage: 1,
          optionCode: 'B',
          title: 'Deploy Phased Co-Pilot AI with Store Reskilling Pact',
          hour: 24,
        },
        {
          stage: 2,
          optionCode: 'B',
          title: 'Publish Transparent AI Privacy Charter & Margin Audit',
          hour: 48,
        },
        {
          stage: 3,
          optionCode: 'B',
          title: 'Execute Tripartite Institutional Growth Compact',
          hour: 72,
        },
      ],
      negotiationCount: 2,
      assessment: {
        hasSufficientEvidence: true,
        overallScore: 81,
        readinessTier: 'Board-Ready Executive',
        executiveSummary:
          'Balanced phased automation with transparent data governance and tripartite stakeholder alignment.',
        dimensions: [
          {
            key: 'strategicThinking',
            label: 'Strategic Thinking',
            score: 83,
            rationale: 'Sequenced capital efficiency alongside phased hub stabilisation.',
            evidence: ['Stage 1 Option B', 'Stage 3 Option B'],
          },
          {
            key: 'ethicalDecisionMaking',
            label: 'Ethical Decision-Making',
            score: 84,
            rationale: 'Protected workforce reskilling and shopper opt-out governance.',
            evidence: ['Privacy Charter enacted at Hour 48'],
          },
          {
            key: 'riskManagement',
            label: 'Risk Management',
            score: 79,
            rationale: 'Contained workforce and privacy thresholds without cascading defaults.',
            evidence: ['Zero unresolved critical crises at Hour 72'],
          },
          {
            key: 'stakeholderAwareness',
            label: 'Stakeholder Awareness',
            score: 80,
            rationale: 'Maintained multi-stakeholder coalition trust above 58.',
            evidence: ['2 DealMaster negotiations closed'],
          },
          {
            key: 'longTermVision',
            label: 'Long-Term Vision',
            score: 81,
            rationale: 'Committed to sustainable post-crisis capability building.',
            evidence: ['Tripartite Institutional Compact'],
          },
        ],
        strengths: ['Consistent coalition building', 'Balanced ethical & EBITDA discipline'],
        areasForImprovement: ['Accelerate Stage 1 hub throughput earlier'],
        keyDecisionsSummary: [
          {
            stage: 1,
            hour: 24,
            title: 'Deploy Phased Co-Pilot AI with Store Reskilling Pact',
            impactSummary: 'Stabilised workforce trust while initiating ERP telemetry.',
          },
          {
            stage: 2,
            hour: 48,
            title: 'Publish Transparent AI Privacy Charter & Margin Audit',
            impactSummary: 'Protected shopper trust and investor discipline.',
          },
          {
            stage: 3,
            hour: 72,
            title: 'Execute Tripartite Institutional Growth Compact',
            impactSummary: 'Delivered 67/100 overall stability at Hour 72.',
          },
        ],
        recommendations: ['Continue testing aggressive margin counterfactuals in What-If Lab.'],
        generatedAt: now,
      },
      updatedAt: now,
    },
  ];

  return {
    users,
    scenarios,
    negotiations: [],
    assignments,
    submissions,
    simulationSessions: {},
  };
}

function ensureStoreFile(): LocalStoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const seed = buildSeedStoreData();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    const seed = buildSeedStoreData();
    const merged: LocalStoreData = {
      users: Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : seed.users,
      scenarios:
        Array.isArray(parsed.scenarios) && parsed.scenarios.length > 0
          ? parsed.scenarios
          : seed.scenarios,
      negotiations: Array.isArray(parsed.negotiations) ? parsed.negotiations : [],
      assignments: Array.isArray(parsed.assignments) ? parsed.assignments : seed.assignments,
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : seed.submissions,
      simulationSessions: parsed.simulationSessions ?? {},
    };
    return merged;
  } catch {
    const seed = buildSeedStoreData();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

function saveStoreFile(data: LocalStoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, 'ceo72-store.tmp.json');
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export class EcosystemStore {
  getUsers(): StoredUser[] {
    return ensureStoreFile().users;
  }

  getPublicUsers(): PublicUser[] {
    return this.getUsers().map(toPublicUser);
  }

  findUserByEmail(email: string): StoredUser | undefined {
    const normalized = email.trim().toLowerCase();
    return this.getUsers().find((u) => u.email.toLowerCase() === normalized);
  }

  findUserById(id: string): StoredUser | undefined {
    return this.getUsers().find((u) => u.id === id);
  }

  async createUser(user: StoredUser): Promise<PublicUser> {
    const data = ensureStoreFile();
    data.users.push(user);
    saveStoreFile(data);

    const supabase = getSupabaseClient();
    if (supabase) {
      await safeSupabaseExec(() =>
        supabase.from('users').upsert({
          id: user.id,
          email: user.email,
          name: user.name,
          password_hash: user.passwordHash,
          role: user.role,
          team_name: user.teamName ?? null,
          created_at: user.createdAt,
        })
      );
    }
    return toPublicUser(user);
  }

  // Scenarios
  listScenariosForUser(user?: PublicUser): CustomScenario[] {
    const all = ensureStoreFile().scenarios;
    return all.filter((sc) => {
      if (sc.status === 'published') return true;
      if (!user) return false;
      if (user.role === 'admin') return true;
      if (sc.ownerId === user.id) return true;
      return sc.sharedWithUserIds.includes(user.id);
    });
  }

  getScenarioById(id: string): CustomScenario | undefined {
    return ensureStoreFile().scenarios.find((s) => s.id === id);
  }

  async upsertScenario(scenario: CustomScenario): Promise<CustomScenario> {
    const data = ensureStoreFile();
    const idx = data.scenarios.findIndex((s) => s.id === scenario.id);
    if (idx >= 0) {
      data.scenarios[idx] = scenario;
    } else {
      data.scenarios.unshift(scenario);
    }
    saveStoreFile(data);

    const supabase = getSupabaseClient();
    if (supabase) {
      await safeSupabaseExec(() =>
        supabase.from('custom_scenarios').upsert({
          id: scenario.id,
          title: scenario.title,
          industry: scenario.industry,
          region: scenario.region,
          difficulty: scenario.difficulty,
          status: scenario.status,
          owner_id: scenario.ownerId === 'system' ? null : scenario.ownerId,
          owner_name: scenario.ownerName,
          payload: scenario,
          updated_at: scenario.updatedAt,
        })
      );
    }
    return scenario;
  }

  async deleteScenario(id: string): Promise<boolean> {
    const data = ensureStoreFile();
    const before = data.scenarios.length;
    data.scenarios = data.scenarios.filter((s) => s.id !== id);
    if (data.scenarios.length === before) return false;
    saveStoreFile(data);

    const supabase = getSupabaseClient();
    if (supabase) {
      await safeSupabaseExec(() => supabase.from('custom_scenarios').delete().eq('id', id));
    }
    return true;
  }

  // Negotiations
  listNegotiations(simulationSessionId?: string): NegotiationSession[] {
    const list = ensureStoreFile().negotiations;
    if (!simulationSessionId) return list;
    return list.filter((n) => n.simulationSessionId === simulationSessionId);
  }

  getNegotiationById(id: string): NegotiationSession | undefined {
    return ensureStoreFile().negotiations.find((n) => n.id === id);
  }

  async upsertNegotiation(neg: NegotiationSession): Promise<NegotiationSession> {
    const data = ensureStoreFile();
    const idx = data.negotiations.findIndex((n) => n.id === neg.id);
    if (idx >= 0) {
      data.negotiations[idx] = neg;
    } else {
      data.negotiations.unshift(neg);
    }
    saveStoreFile(data);

    const supabase = getSupabaseClient();
    if (supabase) {
      await safeSupabaseExec(() =>
        supabase.from('negotiation_sessions').upsert({
          id: neg.id,
          simulation_session_id: neg.simulationSessionId,
          user_id: neg.userId ?? null,
          stakeholder_category: neg.stakeholder.category,
          stakeholder_name: neg.stakeholder.name,
          status: neg.status,
          progress_score: neg.progressScore,
          payload: neg,
          updated_at: neg.updatedAt,
        })
      );
      if (neg.outcome) {
        const outcome = neg.outcome;
        await safeSupabaseExec(() =>
          supabase.from('negotiation_outcomes').upsert({
            id: outcome.id,
            negotiation_id: neg.id,
            simulation_session_id: neg.simulationSessionId,
            outcome_status: outcome.status,
            overall_score: outcome.evaluation.overallScore,
            kpi_deltas: outcome.kpiDeltas,
            evaluation: outcome.evaluation,
            created_at: outcome.createdAt,
          })
        );
      }
    }
    return neg;
  }

  // Assignments & Submissions
  listAssignmentsForUser(user: PublicUser): SimulationAssignment[] {
    const all = ensureStoreFile().assignments;
    if (user.role === 'admin') return all;
    if (user.role === 'teacher') {
      return all.filter((a) => a.teacherId === user.id);
    }
    return all.filter(
      (a) =>
        a.assigneeIds.includes(user.id) ||
        (user.teamName ? a.assigneeIds.includes(user.teamName) : false)
    );
  }

  async createAssignment(
    assignment: SimulationAssignment,
    initialSubmissions: AssignmentSubmission[]
  ): Promise<SimulationAssignment> {
    const data = ensureStoreFile();
    data.assignments.unshift(assignment);
    for (const sub of initialSubmissions) {
      const idx = data.submissions.findIndex((s) => s.id === sub.id);
      if (idx >= 0) data.submissions[idx] = sub;
      else data.submissions.unshift(sub);
    }
    saveStoreFile(data);

    const supabase = getSupabaseClient();
    if (supabase) {
      await safeSupabaseExec(() =>
        supabase.from('simulation_assignments').upsert({
          id: assignment.id,
          title: assignment.title,
          scenario_id: assignment.scenarioId,
          scenario_title: assignment.scenarioTitle,
          teacher_id: assignment.teacherId,
          teacher_name: assignment.teacherName,
          target_type: assignment.targetType,
          difficulty: assignment.difficulty,
          deadline: assignment.deadline,
          payload: assignment,
          created_at: assignment.createdAt,
        })
      );
    }
    return assignment;
  }

  listSubmissionsForUser(user: PublicUser): AssignmentSubmission[] {
    const data = ensureStoreFile();
    if (user.role === 'admin') return data.submissions;
    if (user.role === 'teacher') {
      const teacherAssignmentIds = new Set(
        data.assignments.filter((a) => a.teacherId === user.id).map((a) => a.id)
      );
      return data.submissions.filter((s) => teacherAssignmentIds.has(s.assignmentId));
    }
    return data.submissions.filter((s) => s.studentId === user.id);
  }

  getSubmissionById(id: string): AssignmentSubmission | undefined {
    return ensureStoreFile().submissions.find((s) => s.id === id);
  }

  async upsertSubmission(sub: AssignmentSubmission): Promise<AssignmentSubmission> {
    const data = ensureStoreFile();
    const idx = data.submissions.findIndex((s) => s.id === sub.id);
    if (idx >= 0) {
      data.submissions[idx] = sub;
    } else {
      data.submissions.unshift(sub);
    }
    saveStoreFile(data);

    const supabase = getSupabaseClient();
    if (supabase) {
      await safeSupabaseExec(() =>
        supabase.from('assignment_submissions').upsert({
          id: sub.id,
          assignment_id: sub.assignmentId,
          student_id: sub.studentId,
          student_name: sub.studentName,
          team_name: sub.teamName ?? null,
          simulation_session_id: sub.simulationSessionId,
          status: sub.status,
          hours_elapsed: sub.hoursElapsed,
          stability_index: sub.stabilityIndex,
          overall_score: sub.overallScore,
          readiness_tier: sub.readinessTier,
          teacher_grade: sub.teacherGrade ?? null,
          teacher_evaluation_note: sub.teacherEvaluationNote ?? null,
          payload: sub,
          updated_at: sub.updatedAt,
        })
      );
    }
    return sub;
  }

  saveSimulationSessionLocal(session: SimulationSession, ownerUserId?: string): void {
    const data = ensureStoreFile();
    data.simulationSessions[session.id] = { session, ownerUserId };
    saveStoreFile(data);
  }

  getSimulationSessionLocal(id: string): SimulationSession | null {
    const entry = ensureStoreFile().simulationSessions[id];
    return entry?.session ?? null;
  }
}

export const store = new EcosystemStore();

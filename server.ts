import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  AuthenticatedRequest,
  hashPassword,
  issueAuthToken,
  optionalAuthMiddleware,
  requireAuth,
  requireRole,
  toPublicUser,
  UserRole,
  verifyPassword,
} from './server/auth';
import {
  generateCustomScenarioAI,
  generateStudentCoachingAI,
  getGeminiClient,
  regenerateScenarioSectionAI,
  runBoardroomAI,
  runNegotiationEvaluationAI,
  runNegotiationTurnAI,
  runStrategicAnalysisAI,
} from './server/ai';
import {
  checkSupabaseStatus,
  getSupabaseClient,
  isMissingSupabaseSchemaError,
  markSupabaseSchemaPending,
  store,
} from './server/store';
import { computeTeacherAnalytics } from './src/engine/analyticsEngine';
import { generateLeadershipAssessment } from './src/engine/assessmentEngine';
import {
  buildDeterministicNegotiationReply,
  buildNegotiationStakeholders,
  computeDeterministicNegotiationEvaluation,
  computeNegotiationOutcome,
  evaluateProposalProgress,
} from './src/engine/negotiationEngine';
import {
  AssignmentSubmission,
  CustomScenario,
  IndustrySector,
  NegotiationCategory,
  NegotiationProposal,
  NegotiationSession,
  NegotiationStatus,
  ScenarioDifficulty,
  SimulationAssignment,
  SimulationSession,
} from './src/types/simulation';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const VALID_STAKEHOLDERS = new Set(['investor', 'employee', 'customer', 'operations']);
const VALID_NEG_CATEGORIES = new Set<NegotiationCategory>([
  'investor',
  'supplier',
  'partner',
  'executive',
  'customer',
  'regulator',
]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use(optionalAuthMiddleware);

  // ==========================================================================
  // HEALTH & CAPABILITIES
  // ==========================================================================
  app.get('/api/health', async (_req: Request, res: Response) => {
    const geminiConfigured = Boolean(getGeminiClient());
    const { supabaseConfigured, supabaseSchemaReady } = await checkSupabaseStatus();
    res.json({
      ok: true,
      geminiConfigured,
      supabaseConfigured,
      supabaseSchemaReady,
      persistenceMode: supabaseSchemaReady ? 'supabase' : 'server_local_store',
    });
  });

  // ==========================================================================
  // AUTHENTICATION & RBAC
  // ==========================================================================
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    const { email, name, password, role, teamName } = req.body ?? {};
    if (
      typeof email !== 'string' ||
      !email.includes('@') ||
      typeof name !== 'string' ||
      name.trim().length < 2 ||
      typeof password !== 'string' ||
      password.length < 6
    ) {
      res.status(400).json({
        ok: false,
        error: 'Valid email, name (min 2 chars), and password (min 6 chars) are required.',
      });
      return;
    }

    const requestedRole: UserRole =
      role === 'teacher' || role === 'admin' ? role : 'student';

    if (store.findUserByEmail(email)) {
      res.status(409).json({ ok: false, error: 'An account with this email already exists.' });
      return;
    }

    const newUser = {
      id: `user-${Date.now()}`,
      email: email.trim().toLowerCase(),
      name: name.trim(),
      role: requestedRole,
      teamName:
        typeof teamName === 'string' && teamName.trim() ? teamName.trim() : undefined,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    const publicUser = await store.createUser(newUser);
    const token = issueAuthToken(publicUser);
    res.status(201).json({ ok: true, user: publicUser, token });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ ok: false, error: 'Email and password are required.' });
      return;
    }
    const user = store.findUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ ok: false, error: 'Invalid email or password.' });
      return;
    }
    const publicUser = toPublicUser(user);
    const token = issueAuthToken(publicUser);
    res.json({ ok: true, user: publicUser, token });
  });

  // Explicit sandbox quick-auth using real server accounts + scrypt-verified issueAuthToken
  app.post('/api/auth/sandbox-signin', (req: Request, res: Response) => {
    const { role } = req.body ?? {};
    const targetEmail =
      role === 'admin'
        ? 'admin@ceo72.edu'
        : role === 'teacher'
        ? 'teacher@ceo72.edu'
        : 'student@ceo72.edu';
    const user = store.findUserByEmail(targetEmail);
    if (!user) {
      res.status(404).json({ ok: false, error: 'Sandbox account not found.' });
      return;
    }
    const publicUser = toPublicUser(user);
    const token = issueAuthToken(publicUser);
    res.json({ ok: true, user: publicUser, token });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ ok: true, user: req.authUser });
  });

  // ==========================================================================
  // EXISTING CEO 72 AI BOARDROOM & ANALYSIS ENDPOINTS (PRESERVED)
  // ==========================================================================
  app.post('/api/ai/boardroom', async (req: Request, res: Response) => {
    const { stakeholderId, userMessage, stakeholderProfile, simulationContext, conversationHistory } =
      req.body ?? {};

    if (
      typeof stakeholderId !== 'string' ||
      !VALID_STAKEHOLDERS.has(stakeholderId) ||
      typeof userMessage !== 'string' ||
      userMessage.trim().length === 0 ||
      userMessage.trim().length > 1500
    ) {
      res.status(400).json({ ok: false, error: 'Invalid boardroom request payload.' });
      return;
    }

    try {
      const data = await runBoardroomAI({
        stakeholderProfile: stakeholderProfile ?? {},
        simulationContext: simulationContext ?? {},
        conversationHistory: Array.isArray(conversationHistory) ? conversationHistory : [],
        userMessage,
      });
      res.json({ ok: true, source: 'gemini', data });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini request failed.';
      if (message === 'GEMINI_UNAVAILABLE') {
        res.status(503).json({
          ok: false,
          unavailable: true,
          error: 'Gemini API key is not configured on the server.',
        });
        return;
      }
      res.status(502).json({ ok: false, error: message });
    }
  });

  app.post('/api/ai/analyze', async (req: Request, res: Response) => {
    const { analysisType, targetTitle, simulationContext } = req.body ?? {};

    if (
      typeof analysisType !== 'string' ||
      !['decision_option', 'crisis_briefing', 'leadership_summary'].includes(analysisType)
    ) {
      res.status(400).json({ ok: false, error: 'Invalid analysis type.' });
      return;
    }

    try {
      const data = await runStrategicAnalysisAI({
        analysisType: analysisType as 'decision_option' | 'crisis_briefing' | 'leadership_summary',
        targetTitle: String(targetTitle ?? 'Current Simulation State'),
        simulationContext: simulationContext ?? {},
      });
      res.json({ ok: true, source: 'gemini', data });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini analysis failed.';
      if (message === 'GEMINI_UNAVAILABLE') {
        res.status(503).json({
          ok: false,
          unavailable: true,
          error: 'Gemini API key is not configured on the server.',
        });
        return;
      }
      res.status(502).json({ ok: false, error: message });
    }
  });

  // ==========================================================================
  // EXISTING SESSIONS PERSISTENCE + ASSIGNMENT SUBMISSION SYNC
  // ==========================================================================
  app.get('/api/sessions/:id', async (req: Request, res: Response) => {
    const localSession = store.getSimulationSessionLocal(String(req.params.id));
    const supabase = getSupabaseClient();
    if (!supabase) {
      res.json({
        ok: true,
        configured: true,
        persistenceMode: 'server_local_store',
        session: localSession,
      });
      return;
    }
    try {
      const { data, error } = await supabase
        .from('simulation_sessions')
        .select('id, payload, updated_at')
        .eq('id', req.params.id)
        .maybeSingle();

      if (error) {
        if (isMissingSupabaseSchemaError(error)) {
          markSupabaseSchemaPending();
          res.json({
            ok: true,
            configured: true,
            persistenceMode: 'server_local_store',
            supabaseSchemaPending: true,
            session: localSession,
          });
          return;
        }
        res.status(500).json({ ok: false, error: error.message });
        return;
      }

      res.json({
        ok: true,
        configured: true,
        persistenceMode: 'supabase',
        session: data?.payload ?? localSession,
      });
    } catch (err) {
      if (isMissingSupabaseSchemaError(err)) {
        markSupabaseSchemaPending();
        res.json({
          ok: true,
          configured: true,
          persistenceMode: 'server_local_store',
          supabaseSchemaPending: true,
          session: localSession,
        });
        return;
      }
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Database read failed.',
      });
    }
  });

  app.post('/api/sessions', async (req: AuthenticatedRequest, res: Response) => {
    const { session } = req.body ?? {};
    if (!session || typeof session.id !== 'string') {
      res.status(400).json({ ok: false, error: 'Valid session payload required.' });
      return;
    }

    const typedSession = session as SimulationSession;
    store.saveSimulationSessionLocal(typedSession, req.authUser?.id);

    // Automatically sync assigned student simulation progress to AssignmentSubmission
    if (typedSession.assignmentId && req.authUser) {
      const assignment = store
        .listAssignmentsForUser(req.authUser)
        .find((a) => a.id === typedSession.assignmentId);
      if (assignment) {
        const assessment = generateLeadershipAssessment(typedSession);
        const subId = `sub-${assignment.id}-${req.authUser.id}`;
        const existingSub = store.getSubmissionById(subId);
        const updatedSub: AssignmentSubmission = {
          id: subId,
          assignmentId: assignment.id,
          assignmentTitle: assignment.title,
          scenarioId: assignment.scenarioId,
          scenarioTitle: assignment.scenarioTitle,
          studentId: req.authUser.id,
          studentName: req.authUser.name,
          teamName: req.authUser.teamName,
          simulationSessionId: typedSession.id,
          status:
            typedSession.company.status === 'completed'
              ? 'completed'
              : typedSession.company.hoursElapsed > 0 ||
                typedSession.history.decisions.length > 0
              ? 'in_progress'
              : 'assigned',
          hoursElapsed: typedSession.company.hoursElapsed,
          stabilityIndex: typedSession.company.stabilityIndex,
          overallScore: assessment.hasSufficientEvidence ? assessment.overallScore : 0,
          readinessTier: assessment.hasSufficientEvidence
            ? assessment.readinessTier
            : 'In Progress',
          decisionsSummary: typedSession.history.decisions.map((d) => ({
            stage: d.stage,
            optionCode: d.option.code,
            title: d.option.title,
            hour: d.hourMade,
          })),
          negotiationCount: (typedSession.negotiationOutcomes ?? []).length,
          assessment: assessment.hasSufficientEvidence ? assessment : null,
          teacherGrade: existingSub?.teacherGrade,
          teacherEvaluationNote: existingSub?.teacherEvaluationNote,
          evaluatedAt: existingSub?.evaluatedAt,
          updatedAt: new Date().toISOString(),
        };
        await store.upsertSubmission(updatedSub);
      }
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      res.json({ ok: true, configured: true, persistenceMode: 'server_local_store' });
      return;
    }

    try {
      const { error } = await supabase.from('simulation_sessions').upsert({
        id: typedSession.id,
        ceo_name: String(typedSession.ceoName ?? 'CEO'),
        stage: Number(typedSession.company?.stage ?? 1),
        hours_remaining: Number(typedSession.company?.hoursRemaining ?? 72),
        stability_index: Number(typedSession.company?.stabilityIndex ?? 50),
        payload: typedSession,
        updated_at: new Date().toISOString(),
      });

      if (error) {
        if (isMissingSupabaseSchemaError(error)) {
          markSupabaseSchemaPending();
          res.json({
            ok: true,
            configured: true,
            persistenceMode: 'server_local_store',
            supabaseSchemaPending: true,
          });
          return;
        }
        res.status(500).json({ ok: false, error: error.message });
        return;
      }

      res.json({ ok: true, configured: true, persistenceMode: 'supabase' });
    } catch (err) {
      if (isMissingSupabaseSchemaError(err)) {
        markSupabaseSchemaPending();
        res.json({
          ok: true,
          configured: true,
          persistenceMode: 'server_local_store',
          supabaseSchemaPending: true,
        });
        return;
      }
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Database write failed.',
      });
    }
  });

  // ==========================================================================
  // DEALMASTER — AI NEGOTIATION ARENA ROUTES
  // ==========================================================================
  app.get('/api/negotiations', (req: AuthenticatedRequest, res: Response) => {
    const simId =
      typeof req.query.simulationSessionId === 'string'
        ? req.query.simulationSessionId
        : undefined;
    const items = store.listNegotiations(simId);
    res.json({ ok: true, negotiations: items });
  });

  app.post('/api/negotiations', async (req: AuthenticatedRequest, res: Response) => {
    const { simulationSessionId, category, companyName } = req.body ?? {};
    if (
      typeof simulationSessionId !== 'string' ||
      typeof category !== 'string' ||
      !VALID_NEG_CATEGORIES.has(category as NegotiationCategory)
    ) {
      res.status(400).json({ ok: false, error: 'Valid simulationSessionId and stakeholder category required.' });
      return;
    }

    const profiles = buildNegotiationStakeholders(
      typeof companyName === 'string' && companyName.trim()
        ? companyName.trim()
        : 'BharatNext Retail'
    );
    const stakeholder = profiles[category as NegotiationCategory];
    const now = new Date().toISOString();

    const negotiation: NegotiationSession = {
      id: `neg-${Date.now()}`,
      simulationSessionId,
      userId: req.authUser?.id,
      stakeholder,
      status: 'active',
      progressScore: 30,
      flexibilityRemaining: stakeholder.flexibility,
      currentStance: 'Opening Mandate Review',
      latestCounteroffer: null,
      proposals: [],
      messages: [
        {
          id: `neg-msg-${Date.now()}`,
          sender: 'stakeholder',
          content: stakeholder.openingPosition,
          createdAt: now,
          source: 'system',
        },
      ],
      outcome: null,
      createdAt: now,
      updatedAt: now,
    };

    await store.upsertNegotiation(negotiation);
    res.status(201).json({ ok: true, negotiation });
  });

  app.post('/api/negotiations/:id/message', async (req: AuthenticatedRequest, res: Response) => {
    const neg = store.getNegotiationById(String(req.params.id));
    if (!neg) {
      res.status(404).json({ ok: false, error: 'Negotiation session not found.' });
      return;
    }
    if (neg.status !== 'active') {
      res.status(400).json({ ok: false, error: 'Negotiation has already concluded.' });
      return;
    }

    const { userMessage, proposal, simulationContext, forceDemoMode } = req.body ?? {};
    if (typeof userMessage !== 'string' || userMessage.trim().length === 0) {
      res.status(400).json({ ok: false, error: 'Message content is required.' });
      return;
    }

    let structuredProposal: NegotiationProposal | undefined;
    let progressAfterProp = neg.progressScore;
    let flexAfterProp = neg.flexibilityRemaining;

    if (proposal && typeof proposal === 'object') {
      structuredProposal = {
        id: `prop-${Date.now()}`,
        submittedAt: new Date().toISOString(),
        headline: String(proposal.headline ?? 'Executive Proposal').slice(0, 140),
        financialCommitment:
          proposal.financialCommitment === 'conservative' ||
          proposal.financialCommitment === 'aggressive'
            ? proposal.financialCommitment
            : 'balanced',
        timelineWeeks: Math.max(2, Math.min(52, Number(proposal.timelineWeeks ?? 8))),
        concessionLevel:
          proposal.concessionLevel === 'firm' || proposal.concessionLevel === 'generous'
            ? proposal.concessionLevel
            : 'moderate',
        governanceGuarantee: String(proposal.governanceGuarantee ?? '').slice(0, 300),
        termsSummary: String(proposal.termsSummary ?? userMessage).slice(0, 500),
      };

      const evalProp = evaluateProposalProgress({
        stakeholder: neg.stakeholder,
        proposal: structuredProposal,
        currentProgress: neg.progressScore,
        currentFlexibility: neg.flexibilityRemaining,
      });
      progressAfterProp = evalProp.nextProgress;
      flexAfterProp = evalProp.nextFlexibility;
    }

    const ceoMsg = {
      id: `neg-msg-ceo-${Date.now()}`,
      sender: 'ceo' as const,
      content: userMessage.trim().slice(0, 1500),
      createdAt: new Date().toISOString(),
      source: 'user_input' as const,
      proposal: structuredProposal,
    };

    const tempSession: NegotiationSession = {
      ...neg,
      progressScore: progressAfterProp,
      flexibilityRemaining: flexAfterProp,
      proposals: structuredProposal ? [...neg.proposals, structuredProposal] : neg.proposals,
      messages: [...neg.messages, ceoMsg],
    };

    let aiResult: {
      reply: string;
      stanceSummary: string;
      counterofferSummary: string;
      progressDelta: number;
      flexibilityDelta: number;
    };
    let source: 'gemini' | 'demo_fallback' = 'gemini';

    if (forceDemoMode) {
      source = 'demo_fallback';
      aiResult = buildDeterministicNegotiationReply({
        stakeholder: neg.stakeholder,
        userMessage,
        proposal: structuredProposal,
        progressScore: progressAfterProp,
        flexibilityRemaining: flexAfterProp,
        companyName: String(simulationContext?.companyName ?? 'BharatNext Retail'),
        stabilityIndex: Number(simulationContext?.stabilityIndex ?? 52),
      });
    } else {
      try {
        aiResult = await runNegotiationTurnAI({
          negotiation: tempSession,
          userMessage,
          proposal: structuredProposal,
          simulationContext: simulationContext ?? {},
        });
      } catch {
        source = 'demo_fallback';
        aiResult = buildDeterministicNegotiationReply({
          stakeholder: neg.stakeholder,
          userMessage,
          proposal: structuredProposal,
          progressScore: progressAfterProp,
          flexibilityRemaining: flexAfterProp,
          companyName: String(simulationContext?.companyName ?? 'BharatNext Retail'),
          stabilityIndex: Number(simulationContext?.stabilityIndex ?? 52),
        });
      }
    }

    const finalProgress = Math.max(
      0,
      Math.min(100, progressAfterProp + (structuredProposal ? Math.round(aiResult.progressDelta * 0.4) : aiResult.progressDelta))
    );
    const finalFlex = Math.max(
      0,
      Math.min(100, flexAfterProp + aiResult.flexibilityDelta)
    );

    const stakeholderMsg = {
      id: `neg-msg-st-${Date.now() + 1}`,
      sender: 'stakeholder' as const,
      content: aiResult.reply,
      createdAt: new Date().toISOString(),
      source,
      counterofferSummary: aiResult.counterofferSummary || undefined,
    };

    const updated: NegotiationSession = {
      ...tempSession,
      progressScore: finalProgress,
      flexibilityRemaining: finalFlex,
      currentStance: aiResult.stanceSummary,
      latestCounteroffer: aiResult.counterofferSummary || neg.latestCounteroffer,
      messages: [...tempSession.messages, stakeholderMsg],
      updatedAt: new Date().toISOString(),
    };

    await store.upsertNegotiation(updated);
    res.json({ ok: true, source, negotiation: updated });
  });

  app.post('/api/negotiations/:id/conclude', async (req: AuthenticatedRequest, res: Response) => {
    const neg = store.getNegotiationById(String(req.params.id));
    if (!neg) {
      res.status(404).json({ ok: false, error: 'Negotiation session not found.' });
      return;
    }

    const { status, agreementTerms, sessionSnapshot, forceDemoMode } = req.body ?? {};
    const finalStatus: Exclude<NegotiationStatus, 'active'> =
      status === 'accepted' || status === 'partial' || status === 'rejected'
        ? status
        : neg.progressScore >= 68
        ? 'accepted'
        : neg.progressScore >= 45
        ? 'partial'
        : 'rejected';

    const terms =
      typeof agreementTerms === 'string' && agreementTerms.trim()
        ? agreementTerms.trim()
        : neg.proposals[neg.proposals.length - 1]?.headline ??
          neg.latestCounteroffer ??
          'Standard executive covenant';

    let evaluation;
    if (!forceDemoMode) {
      try {
        evaluation = await runNegotiationEvaluationAI({
          negotiation: neg,
          finalStatus,
          agreementTerms: terms,
        });
      } catch {
        evaluation = computeDeterministicNegotiationEvaluation({
          negotiation: neg,
          finalStatus,
        });
      }
    } else {
      evaluation = computeDeterministicNegotiationEvaluation({
        negotiation: neg,
        finalStatus,
      });
    }

    const outcome = computeNegotiationOutcome({
      session: (sessionSnapshot as SimulationSession) ?? {
        company: { hoursElapsed: 0 },
      },
      negotiation: neg,
      finalStatus,
      agreementTerms: terms,
      evaluation,
    });

    const concluded: NegotiationSession = {
      ...neg,
      status: finalStatus,
      outcome,
      currentStance:
        finalStatus === 'accepted'
          ? 'Agreement Executed'
          : finalStatus === 'partial'
          ? 'Conditional Compact Signed'
          : 'Talks Terminated',
      messages: [
        ...neg.messages,
        {
          id: `neg-msg-sys-${Date.now()}`,
          sender: 'system',
          content: outcome.summary,
          createdAt: new Date().toISOString(),
          source: 'system',
        },
      ],
      updatedAt: new Date().toISOString(),
    };

    await store.upsertNegotiation(concluded);
    res.json({ ok: true, negotiation: concluded, outcome });
  });

  // ==========================================================================
  // SCENARIO STUDIO ROUTES
  // ==========================================================================
  app.get('/api/scenarios', (req: AuthenticatedRequest, res: Response) => {
    const scenarios = store.listScenariosForUser(req.authUser);
    res.json({ ok: true, scenarios });
  });

  app.post(
    '/api/scenarios/generate',
    requireAuth,
    requireRole(['teacher', 'admin']),
    async (req: AuthenticatedRequest, res: Response) => {
      const { prompt, industry, region, difficulty } = req.body ?? {};
      if (typeof prompt !== 'string' || prompt.trim().length < 10) {
        res.status(400).json({
          ok: false,
          error: 'Please provide a descriptive crisis prompt (at least 10 characters).',
        });
        return;
      }

      try {
        const scenario = await generateCustomScenarioAI({
          prompt,
          industry: (industry as IndustrySector) || 'Technology',
          region: region === 'International' ? 'International' : 'India',
          difficulty:
            difficulty === 'elevated' || difficulty === 'executive'
              ? difficulty
              : 'standard',
          ownerId: req.authUser!.id,
          ownerName: req.authUser!.name,
        });
        await store.upsertScenario(scenario);
        res.status(201).json({ ok: true, source: 'gemini', scenario });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Scenario generation failed.';
        res.status(message === 'GEMINI_UNAVAILABLE' ? 503 : 502).json({
          ok: false,
          error:
            message === 'GEMINI_UNAVAILABLE'
              ? 'Gemini API key is not configured on the server.'
              : message,
        });
      }
    }
  );

  app.post(
    '/api/scenarios/:id/regenerate-section',
    requireAuth,
    requireRole(['teacher', 'admin']),
    async (req: AuthenticatedRequest, res: Response) => {
      const existing = store.getScenarioById(String(req.params.id));
      if (!existing) {
        res.status(404).json({ ok: false, error: 'Scenario not found.' });
        return;
      }
      if (
        existing.ownerId !== req.authUser!.id &&
        req.authUser!.role !== 'admin'
      ) {
        res.status(403).json({ ok: false, error: 'Only the scenario creator or admin may modify this scenario.' });
        return;
      }

      const { section } = req.body ?? {};
      if (!['background', 'unexpectedDevelopments', 'learningObjectives'].includes(section)) {
        res.status(400).json({ ok: false, error: 'Invalid section identifier.' });
        return;
      }

      try {
        const result = await regenerateScenarioSectionAI({
          scenario: existing,
          section,
        });
        const updated: CustomScenario = {
          ...existing,
          companyBackground:
            section === 'background' ? result.companyBackground : existing.companyBackground,
          initialSituation:
            section === 'background' ? result.initialSituation : existing.initialSituation,
          unexpectedDevelopments:
            section === 'unexpectedDevelopments' && result.items.length > 0
              ? result.items
              : existing.unexpectedDevelopments,
          learningObjectives:
            section === 'learningObjectives' && result.items.length > 0
              ? result.items
              : existing.learningObjectives,
          versions: [
            ...existing.versions,
            {
              versionNumber: existing.versions.length + 1,
              summary: `AI regenerated section: ${section}`,
              updatedAt: new Date().toISOString(),
              updatedBy: req.authUser!.name,
            },
          ],
          updatedAt: new Date().toISOString(),
        };
        await store.upsertScenario(updated);
        res.json({ ok: true, scenario: updated });
      } catch (err) {
        res.status(502).json({
          ok: false,
          error: err instanceof Error ? err.message : 'Regeneration failed.',
        });
      }
    }
  );

  app.post(
    '/api/scenarios',
    requireAuth,
    requireRole(['teacher', 'admin']),
    async (req: AuthenticatedRequest, res: Response) => {
      const { scenario } = req.body ?? {};
      if (!scenario || typeof scenario.title !== 'string' || typeof scenario.companyName !== 'string') {
        res.status(400).json({ ok: false, error: 'Valid scenario payload required.' });
        return;
      }

      const existing = scenario.id ? store.getScenarioById(String(scenario.id)) : undefined;
      if (existing && existing.isSystemBuiltIn && req.authUser!.role !== 'admin') {
        res.status(403).json({ ok: false, error: 'Built-in system scenarios cannot be overwritten; duplicate first.' });
        return;
      }
      if (
        existing &&
        existing.ownerId !== req.authUser!.id &&
        req.authUser!.role !== 'admin'
      ) {
        res.status(403).json({ ok: false, error: 'Forbidden: you do not own this scenario.' });
        return;
      }

      const now = new Date().toISOString();
      const saved: CustomScenario = {
        ...(scenario as CustomScenario),
        id: existing ? existing.id : String(scenario.id || `scen-${Date.now()}`),
        ownerId: existing ? existing.ownerId : req.authUser!.id,
        ownerName: existing ? existing.ownerName : req.authUser!.name,
        versions: [
          ...(existing?.versions ?? []),
          {
            versionNumber: (existing?.versions?.length ?? 0) + 1,
            summary: existing ? 'Updated in Scenario Studio' : 'Created draft in Scenario Studio',
            updatedAt: now,
            updatedBy: req.authUser!.name,
          },
        ],
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };

      await store.upsertScenario(saved);
      res.json({ ok: true, scenario: saved });
    }
  );

  app.post(
    '/api/scenarios/:id/duplicate',
    requireAuth,
    requireRole(['teacher', 'admin']),
    async (req: AuthenticatedRequest, res: Response) => {
      const source = store.getScenarioById(String(req.params.id));
      if (!source) {
        res.status(404).json({ ok: false, error: 'Source scenario not found.' });
        return;
      }
      const now = new Date().toISOString();
      const copyId = `scen-${Date.now()}`;
      const copy: CustomScenario = {
        ...JSON.parse(JSON.stringify(source)),
        id: copyId,
        title: `${source.title} (Copy)`,
        status: 'draft',
        isSystemBuiltIn: false,
        ownerId: req.authUser!.id,
        ownerName: req.authUser!.name,
        sharedWithUserIds: [],
        versions: [
          {
            versionNumber: 1,
            summary: `Duplicated from ${source.title}`,
            updatedAt: now,
            updatedBy: req.authUser!.name,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };
      await store.upsertScenario(copy);
      res.status(201).json({ ok: true, scenario: copy });
    }
  );

  app.post(
    '/api/scenarios/:id/share',
    requireAuth,
    requireRole(['teacher', 'admin']),
    async (req: AuthenticatedRequest, res: Response) => {
      const scenario = store.getScenarioById(String(req.params.id));
      if (!scenario) {
        res.status(404).json({ ok: false, error: 'Scenario not found.' });
        return;
      }
      if (scenario.ownerId !== req.authUser!.id && req.authUser!.role !== 'admin') {
        res.status(403).json({ ok: false, error: 'Only the owner or admin can share this scenario.' });
        return;
      }
      const { userId } = req.body ?? {};
      if (typeof userId !== 'string' || !store.findUserById(userId)) {
        res.status(400).json({ ok: false, error: 'Valid target userId required.' });
        return;
      }
      const nextShared = Array.from(new Set([...scenario.sharedWithUserIds, userId]));
      const updated = { ...scenario, sharedWithUserIds: nextShared, updatedAt: new Date().toISOString() };
      await store.upsertScenario(updated);
      res.json({ ok: true, scenario: updated });
    }
  );

  app.delete(
    '/api/scenarios/:id',
    requireAuth,
    requireRole(['teacher', 'admin']),
    async (req: AuthenticatedRequest, res: Response) => {
      const scenario = store.getScenarioById(String(req.params.id));
      if (!scenario) {
        res.status(404).json({ ok: false, error: 'Scenario not found.' });
        return;
      }
      if (scenario.isSystemBuiltIn) {
        res.status(403).json({ ok: false, error: 'Built-in scenarios cannot be deleted.' });
        return;
      }
      if (scenario.status === 'published') {
        res.status(400).json({ ok: false, error: 'Only unpublished drafts can be deleted.' });
        return;
      }
      if (scenario.ownerId !== req.authUser!.id && req.authUser!.role !== 'admin') {
        res.status(403).json({ ok: false, error: 'Only the draft owner or admin may delete it.' });
        return;
      }
      await store.deleteScenario(scenario.id);
      res.json({ ok: true });
    }
  );

  // ==========================================================================
  // TEACHER COMMAND CENTER & STUDENT ASSIGNMENT ROUTES (RBAC-ENFORCED)
  // ==========================================================================
  app.get(
    '/api/student/assignments',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const assignments = store.listAssignmentsForUser(req.authUser!);
      const submissions = store.listSubmissionsForUser(req.authUser!);
      res.json({ ok: true, assignments, submissions });
    }
  );

  app.get(
    '/api/teacher/roster',
    requireAuth,
    requireRole(['teacher', 'admin']),
    (_req: AuthenticatedRequest, res: Response) => {
      const users = store.getPublicUsers();
      const students = users.filter((u) => u.role === 'student');
      const educators = users.filter((u) => u.role === 'teacher' || u.role === 'admin');
      const teams = Array.from(
        new Set(students.map((s) => s.teamName).filter((t): t is string => Boolean(t)))
      );
      res.json({ ok: true, students, educators, teams });
    }
  );

  app.get(
    '/api/teacher/overview',
    requireAuth,
    requireRole(['teacher', 'admin']),
    (req: AuthenticatedRequest, res: Response) => {
      const assignments = store.listAssignmentsForUser(req.authUser!);
      const submissions = store.listSubmissionsForUser(req.authUser!);
      const analytics = computeTeacherAnalytics(assignments, submissions);
      res.json({ ok: true, assignments, submissions, analytics });
    }
  );

  app.post(
    '/api/teacher/assignments',
    requireAuth,
    requireRole(['teacher', 'admin']),
    async (req: AuthenticatedRequest, res: Response) => {
      const { title, scenarioId, targetType, assigneeIds, difficulty, deadline, instructions } =
        req.body ?? {};

      if (
        typeof title !== 'string' ||
        title.trim().length < 3 ||
        typeof scenarioId !== 'string' ||
        !Array.isArray(assigneeIds) ||
        assigneeIds.length === 0
      ) {
        res.status(400).json({
          ok: false,
          error: 'Assignment title, scenarioId, and at least one student/team target are required.',
        });
        return;
      }

      const scenario = store.getScenarioById(scenarioId);
      if (!scenario) {
        res.status(404).json({ ok: false, error: 'Selected scenario was not found.' });
        return;
      }

      const allStudents = store.getPublicUsers().filter((u) => u.role === 'student');
      const resolvedStudents =
        targetType === 'team'
          ? allStudents.filter((s) => s.teamName && assigneeIds.includes(s.teamName))
          : allStudents.filter((s) => assigneeIds.includes(s.id));

      if (resolvedStudents.length === 0) {
        res.status(400).json({ ok: false, error: 'No matching students found for assignment.' });
        return;
      }

      const now = new Date().toISOString();
      const assignmentId = `assign-${Date.now()}`;

      const assignment: SimulationAssignment = {
        id: assignmentId,
        title: title.trim(),
        scenarioId: scenario.id,
        scenarioTitle: scenario.title,
        teacherId: req.authUser!.id,
        teacherName: req.authUser!.name,
        targetType: targetType === 'team' ? 'team' : 'student',
        assigneeIds,
        assigneeNames:
          targetType === 'team' ? assigneeIds.map(String) : resolvedStudents.map((s) => s.name),
        difficulty:
          difficulty === 'elevated' || difficulty === 'executive'
            ? difficulty
            : scenario.difficulty,
        deadline:
          typeof deadline === 'string' && deadline.trim()
            ? deadline
            : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        instructions:
          typeof instructions === 'string' && instructions.trim()
            ? instructions.trim()
            : 'Complete all 3 strategic stages and document stakeholder trade-offs.',
        createdAt: now,
      };

      const initialSubmissions: AssignmentSubmission[] = resolvedStudents.map((st) => ({
        id: `sub-${assignmentId}-${st.id}`,
        assignmentId,
        assignmentTitle: assignment.title,
        scenarioId: scenario.id,
        scenarioTitle: scenario.title,
        studentId: st.id,
        studentName: st.name,
        teamName: st.teamName,
        simulationSessionId: '',
        status: 'assigned',
        hoursElapsed: 0,
        stabilityIndex: 51,
        overallScore: 0,
        readinessTier: 'Pending',
        decisionsSummary: [],
        negotiationCount: 0,
        assessment: null,
        updatedAt: now,
      }));

      await store.createAssignment(assignment, initialSubmissions);
      res.status(201).json({ ok: true, assignment, submissionsCreated: initialSubmissions.length });
    }
  );

  app.post(
    '/api/teacher/submissions/:id/evaluate',
    requireAuth,
    requireRole(['teacher', 'admin']),
    async (req: AuthenticatedRequest, res: Response) => {
      const sub = store.getSubmissionById(String(req.params.id));
      if (!sub) {
        res.status(404).json({ ok: false, error: 'Submission not found.' });
        return;
      }

      // Enforce educator scope: teachers can only grade their own assignments unless admin
      const teacherAssignments = store.listAssignmentsForUser(req.authUser!);
      if (
        req.authUser!.role !== 'admin' &&
        !teacherAssignments.some((a) => a.id === sub.assignmentId)
      ) {
        res.status(403).json({ ok: false, error: 'Forbidden: submission belongs to another educator.' });
        return;
      }

      const { teacherGrade, teacherEvaluationNote } = req.body ?? {};
      const gradeNum = Math.max(0, Math.min(100, Math.round(Number(teacherGrade ?? 0))));
      const updated: AssignmentSubmission = {
        ...sub,
        teacherGrade: gradeNum,
        teacherEvaluationNote: String(teacherEvaluationNote ?? '').trim().slice(0, 1000),
        evaluatedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await store.upsertSubmission(updated);
      res.json({ ok: true, submission: updated });
    }
  );

  app.post(
    '/api/teacher/submissions/:id/ai-coaching',
    requireAuth,
    requireRole(['teacher', 'admin']),
    async (req: AuthenticatedRequest, res: Response) => {
      const sub = store.getSubmissionById(String(req.params.id));
      if (!sub) {
        res.status(404).json({ ok: false, error: 'Submission not found.' });
        return;
      }
      const teacherAssignments = store.listAssignmentsForUser(req.authUser!);
      if (
        req.authUser!.role !== 'admin' &&
        !teacherAssignments.some((a) => a.id === sub.assignmentId)
      ) {
        res.status(403).json({ ok: false, error: 'Forbidden: submission belongs to another educator.' });
        return;
      }
      try {
        const coaching = await generateStudentCoachingAI(sub);
        res.json({ ok: true, source: 'gemini', coaching });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'AI coaching failed.';
        res.status(message === 'GEMINI_UNAVAILABLE' ? 503 : 502).json({
          ok: false,
          error:
            message === 'GEMINI_UNAVAILABLE'
              ? 'Gemini API key is not configured on the server.'
              : message,
        });
      }
    }
  );

  // ==========================================================================
  // VITE / STATIC SERVING
  // ==========================================================================
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CEO 72 server listening on http://localhost:${PORT}`);
  });
}

startServer();

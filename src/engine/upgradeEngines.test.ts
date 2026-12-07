import test from 'node:test';
import assert from 'node:assert/strict';
import { getPresetLibraryScenarios } from '../data/scenarioPresets';
import { computeTeacherAnalytics } from './analyticsEngine';
import {
  applyNegotiationOutcomeToSession,
  buildNegotiationStakeholders,
  computeNegotiationOutcome,
  evaluateProposalProgress,
} from './negotiationEngine';
import { runCounterfactualReplay } from './replayEngine';
import {
  createInitialSession,
  executeDecision,
  getSessionDecisionOptions,
} from './simulationEngine';
import { AssignmentSubmission, NegotiationSession, SimulationAssignment } from '../types/simulation';

test('Scenario Studio preset launches inside shared CEO 72 engine and supports full 3-stage execution and replay', () => {
  const presets = getPresetLibraryScenarios();
  const medCore = presets.find((s) => s.id === 'medcore-diagnostics-india');
  assert.ok(medCore, 'Expected MedCore preset scenario');

  let session = createInitialSession('server_local_store', 'Dr. Test CEO', medCore);
  assert.equal(session.company.companyName, 'MedCore Diagnostics India');
  assert.equal(session.company.hoursRemaining, 72);
  assert.equal(session.scenarioId, 'medcore-diagnostics-india');

  const stage1Opts = getSessionDecisionOptions(session, 1);
  assert.equal(stage1Opts.length, 3);

  session = executeDecision(session, stage1Opts[1]);
  assert.equal(session.company.hoursElapsed, 24);
  assert.equal(session.history.decisions.length, 1);

  const replay = runCounterfactualReplay({
    actualSession: session,
    stageToCompare: 1,
    alternativeOptionId: stage1Opts[0].id,
  });
  assert.ok(replay);
  assert.equal(replay.actualOption.id, stage1Opts[1].id);
  assert.equal(replay.alternativeOption.id, stage1Opts[0].id);
});

test('DealMaster proposal progress, outcome computation, and live simulation propagation remain bounded and idempotent', () => {
  const session = createInitialSession('server_local_store', 'Arjun Vardhan');
  const investorProfile = buildNegotiationStakeholders(session.company.companyName).investor;

  const propEval = evaluateProposalProgress({
    stakeholder: investorProfile,
    proposal: {
      id: 'prop-1',
      submittedAt: new Date().toISOString(),
      headline: '90-Day EBITDA Covenant',
      financialCommitment: 'balanced',
      timelineWeeks: 12,
      concessionLevel: 'moderate',
      governanceGuarantee: 'Weekly audited cash-burn dashboard shared with board',
      termsSummary: 'Balanced phased payback',
    },
    currentProgress: 35,
    currentFlexibility: investorProfile.flexibility,
  });

  assert.ok(propEval.nextProgress > 35);

  const mockNeg: NegotiationSession = {
    id: 'neg-test-1',
    simulationSessionId: session.id,
    stakeholder: investorProfile,
    status: 'active',
    progressScore: propEval.nextProgress,
    flexibilityRemaining: propEval.nextFlexibility,
    currentStance: 'Constructive',
    latestCounteroffer: null,
    proposals: [],
    messages: [],
    outcome: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const outcome = computeNegotiationOutcome({
    session,
    negotiation: mockNeg,
    finalStatus: 'accepted',
    agreementTerms: '90-Day EBITDA Covenant',
  });

  assert.ok(outcome.kpiDeltas.financialHealth > 0);
  const updated = applyNegotiationOutcomeToSession(session, outcome);
  assert.equal(updated.negotiationOutcomes?.length, 1);
  assert.ok(updated.company.kpis.values.financialHealth <= 100);
  assert.ok(updated.history.butterflyChains.some((b) => b.sourceType === 'negotiation'));

  // Idempotent guard prevents double application
  const secondApply = applyNegotiationOutcomeToSession(updated, outcome);
  assert.equal(secondApply.negotiationOutcomes?.length, 1);
  assert.equal(secondApply.history.butterflyChains.length, updated.history.butterflyChains.length);
});

test('Teacher analytics aggregates cohort metrics, decision distribution, and teams accurately', () => {
  const assignments: SimulationAssignment[] = [
    {
      id: 'a-1',
      title: 'Mandate 1',
      scenarioId: 'bharatnext-retail',
      scenarioTitle: 'BharatNext',
      teacherId: 't-1',
      teacherName: 'Prof. Nair',
      targetType: 'student',
      assigneeIds: ['s-1', 's-2'],
      assigneeNames: ['Student 1', 'Student 2'],
      difficulty: 'standard',
      deadline: new Date().toISOString(),
      instructions: 'Complete all stages',
      createdAt: new Date().toISOString(),
    },
  ];

  const submissions: AssignmentSubmission[] = [
    {
      id: 'sub-1',
      assignmentId: 'a-1',
      assignmentTitle: 'Mandate 1',
      scenarioId: 'bharatnext-retail',
      scenarioTitle: 'BharatNext',
      studentId: 's-1',
      studentName: 'Student 1',
      teamName: 'Alpha',
      simulationSessionId: 'sim-1',
      status: 'completed',
      hoursElapsed: 72,
      stabilityIndex: 70,
      overallScore: 84,
      readinessTier: 'Board-Ready Executive',
      decisionsSummary: [{ stage: 1, optionCode: 'B', title: 'Phased Co-Pilot', hour: 24 }],
      negotiationCount: 1,
      assessment: null,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'sub-2',
      assignmentId: 'a-1',
      assignmentTitle: 'Mandate 1',
      scenarioId: 'bharatnext-retail',
      scenarioTitle: 'BharatNext',
      studentId: 's-2',
      studentName: 'Student 2',
      teamName: 'Beta',
      simulationSessionId: 'sim-2',
      status: 'in_progress',
      hoursElapsed: 24,
      stabilityIndex: 52,
      overallScore: 64,
      readinessTier: 'Emerging',
      decisionsSummary: [{ stage: 1, optionCode: 'A', title: 'Rapid Automation', hour: 24 }],
      negotiationCount: 0,
      assessment: null,
      updatedAt: new Date().toISOString(),
    },
  ];

  const summary = computeTeacherAnalytics(assignments, submissions);
  assert.equal(summary.totalAssigned, 2);
  assert.equal(summary.completedCount, 1);
  assert.equal(summary.activeCount, 1);
  assert.equal(summary.averageOverallScore, 74);
  assert.equal(summary.decisionOptionDistribution[0].optionA, 1);
  assert.equal(summary.decisionOptionDistribution[0].optionB, 1);
  assert.equal(summary.teamComparisons.length, 2);
});

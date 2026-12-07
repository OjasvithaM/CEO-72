import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialSession,
  executeDecision,
  resolveCrisisEvent,
  runTacticalBriefingStep,
} from './simulationEngine';
import { runCounterfactualReplay } from './replayEngine';
import { generateLeadershipAssessment } from './assessmentEngine';
import { clampScore } from './consequenceEngine';

test('initial session initializes BharatNext Retail at 72h with bounded KPIs', () => {
  const session = createInitialSession('local_demo', 'Test CEO');
  assert.equal(session.company.companyName, 'BharatNext Retail');
  assert.equal(session.company.hoursRemaining, 72);
  assert.equal(session.company.hoursElapsed, 0);
  assert.equal(session.company.stage, 1);
  assert.equal(session.pendingDecisionStage, 1);
  assert.equal(session.history.decisions.length, 0);
  assert.ok(session.company.stabilityIndex >= 0 && session.company.stabilityIndex <= 100);
});

test('clampScore enforces 0 to 100 boundaries', () => {
  assert.equal(clampScore(-15), 0);
  assert.equal(clampScore(135), 100);
  assert.equal(clampScore(64.6), 65);
});

test('Aggressive Automation improves efficiency & finance, lowers employee trust, and triggers workforce event', () => {
  const initial = createInitialSession();
  const afterStage1 = executeDecision(initial, 'stage1-aggressive');

  assert.equal(afterStage1.company.hoursElapsed, 24);
  assert.equal(afterStage1.company.hoursRemaining, 48);
  assert.equal(afterStage1.company.stage, 2);
  assert.equal(afterStage1.pendingDecisionStage, 2);
  assert.ok(
    afterStage1.company.kpis.values.operationalEfficiency >
      initial.company.kpis.values.operationalEfficiency
  );
  assert.ok(
    afterStage1.company.kpis.values.employeeTrust <
      initial.company.kpis.values.employeeTrust
  );
  assert.equal(afterStage1.history.butterflyChains.length, 1);
  // Employee trust dropped below 46 -> workforce slowdown event triggered
  const workforceEvent = afterStage1.history.events.find(
    (e) => e.templateId === 'workforce-slowdown'
  );
  assert.ok(workforceEvent, 'Expected workforce slowdown event when Employee Trust < 46');
});

test('Maintain Existing Operations triggers investor review and operational bottleneck', () => {
  const initial = createInitialSession();
  const afterMaintain = executeDecision(initial, 'stage1-maintain');

  assert.ok(afterMaintain.company.kpis.values.financialHealth < 46);
  assert.ok(afterMaintain.company.kpis.values.operationalEfficiency < 46);
  assert.ok(
    afterMaintain.history.events.some((e) => e.templateId === 'investor-margin-review')
  );
  assert.ok(
    afterMaintain.history.events.some((e) => e.templateId === 'supply-chain-bottleneck')
  );
});

test('Crisis event resolution updates event state, KPIs, and advances hours safely', () => {
  const initial = createInitialSession();
  const afterStage1 = executeDecision(initial, 'stage1-aggressive');
  const workforceEvent = afterStage1.history.events.find(
    (e) => e.templateId === 'workforce-slowdown'
  )!;
  assert.equal(workforceEvent.isResolved, false);

  const resolvedSession = resolveCrisisEvent(
    afterStage1,
    workforceEvent.id,
    workforceEvent.actionOptions[0].id
  );
  const updatedEvent = resolvedSession.history.events.find(
    (e) => e.id === workforceEvent.id
  )!;
  assert.equal(updatedEvent.isResolved, true);
  assert.ok(resolvedSession.company.hoursElapsed > afterStage1.company.hoursElapsed);
  assert.ok(
    resolvedSession.company.kpis.values.employeeTrust >
      afterStage1.company.kpis.values.employeeTrust
  );
});

test('Tactical briefing step advances 4h without exceeding pre-Stage-3 cap', () => {
  const initial = createInitialSession();
  const stepped = runTacticalBriefingStep(initial, 'workforce');
  assert.equal(stepped.company.hoursElapsed, 4);
  assert.equal(stepped.company.hoursRemaining, 68);
  assert.equal(
    stepped.company.kpis.values.employeeTrust,
    initial.company.kpis.values.employeeTrust + 2
  );
});

test('Counterfactual replay computes alternative outcomes without mutating actual session', () => {
  const initial = createInitialSession();
  const actualStage1 = executeDecision(initial, 'stage1-gradual');
  const actualStabilityBefore = actualStage1.company.stabilityIndex;
  const actualDecisionCount = actualStage1.history.decisions.length;

  const comparison = runCounterfactualReplay({
    actualSession: actualStage1,
    stageToCompare: 1,
    alternativeOptionId: 'stage1-aggressive',
  });

  assert.ok(comparison);
  assert.equal(comparison.actualOption.id, 'stage1-gradual');
  assert.equal(comparison.alternativeOption.id, 'stage1-aggressive');
  assert.notEqual(
    comparison.actualFinalKpis.employeeTrust,
    comparison.alternativeFinalKpis.employeeTrust
  );
  // Ensure actual session remained untouched
  assert.equal(actualStage1.company.stabilityIndex, actualStabilityBefore);
  assert.equal(actualStage1.history.decisions.length, actualDecisionCount);
  assert.equal(actualStage1.history.decisions[0].option.id, 'stage1-gradual');
});

test('Leadership assessment reflects empty evidence before decisions and computes grounded scores after decisions', () => {
  const initial = createInitialSession();
  const emptyAssessment = generateLeadershipAssessment(initial);
  assert.equal(emptyAssessment.hasSufficientEvidence, false);
  assert.equal(emptyAssessment.overallScore, 0);

  let progressed = executeDecision(initial, 'stage1-gradual');
  progressed = executeDecision(progressed, 'stage2-trust-charter');
  progressed = executeDecision(progressed, 'stage3-balanced-compact');

  assert.equal(progressed.company.status, 'completed');
  assert.equal(progressed.company.hoursRemaining, 0);

  const finalAssessment = generateLeadershipAssessment(progressed);
  assert.equal(finalAssessment.hasSufficientEvidence, true);
  assert.ok(finalAssessment.overallScore > 60 && finalAssessment.overallScore <= 100);
  assert.equal(finalAssessment.keyDecisionsSummary.length, 3);
  assert.equal(finalAssessment.dimensions.length, 5);
});

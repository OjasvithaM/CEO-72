import { KPI_META } from '../data/scenario';
import {
  CounterfactualComparison,
  SimulationSession,
  SimulationStage,
  StakeholderId,
} from '../types/simulation';
import { KPI_KEYS } from './consequenceEngine';
import {
  createInitialSession,
  executeDecision,
  getSessionDecisionOptions,
  getSessionOptionById,
} from './simulationEngine';

/**
 * Runs a completely isolated counterfactual simulation on a fresh cloned state.
 * Never mutates or overwrites the active SimulationSession.
 */
export function runCounterfactualReplay(params: {
  actualSession: SimulationSession;
  stageToCompare: SimulationStage;
  alternativeOptionId: string;
}): CounterfactualComparison | null {
  const { actualSession, stageToCompare, alternativeOptionId } = params;
  const actualDecision = actualSession.history.decisions.find(
    (d) => d.stage === stageToCompare
  );
  const stageOpts = getSessionDecisionOptions(actualSession, stageToCompare);
  const alternativeOption = getSessionOptionById(actualSession, alternativeOptionId);

  // Determine baseline comparison option (either recorded actual decision or Stage 1 default preview)
  const actualOption =
    actualDecision?.option ??
    stageOpts[1] ??
    stageOpts[0];

  if (!actualOption || !alternativeOption) {
    return null;
  }

  // Clone from initial state to ensure deterministic isolation
  let simActual = createInitialSession(
    actualSession.persistenceMode,
    actualSession.ceoName,
    actualSession.activeScenario
  );
  let simAlt = createInitialSession(
    actualSession.persistenceMode,
    actualSession.ceoName,
    actualSession.activeScenario
  );

  const recordedDecisions = actualSession.history.decisions;

  if (recordedDecisions.length > 0) {
    for (const dec of recordedDecisions) {
      simActual = executeDecision(simActual, dec.option.id);
      if (dec.stage === stageToCompare) {
        simAlt = executeDecision(simAlt, alternativeOption.id);
      } else {
        simAlt = executeDecision(simAlt, dec.option.id);
      }
    }
  } else {
    // If user hasn't committed a decision yet, run an isolated preview comparison for stageToCompare
    simActual = executeDecision(simActual, actualOption.id);
    simAlt = executeDecision(simAlt, alternativeOption.id);
  }

  const actualFinalKpis = simActual.company.kpis.values;
  const alternativeFinalKpis = simAlt.company.kpis.values;

  const metricDifferences = KPI_KEYS.map((key) => ({
    key,
    label: KPI_META[key].label,
    actual: actualFinalKpis[key],
    alternative: alternativeFinalKpis[key],
    delta: alternativeFinalKpis[key] - actualFinalKpis[key],
  }));

  const stakeholderComparison = (
    Object.keys(simActual.stakeholders) as StakeholderId[]
  ).map((id) => {
    const aStake = simActual.stakeholders[id];
    const bStake = simAlt.stakeholders[id];
    return {
      stakeholderId: id,
      name: aStake.name,
      role: aStake.role,
      actualTrust: aStake.trustLevel,
      alternativeTrust: bStake.trustLevel,
      actualReaction: aStake.latestStatement,
      alternativeReaction: bStake.latestStatement,
    };
  });

  const gains = metricDifferences
    .filter((m) => m.delta > 0)
    .map((m) => `${m.label} (+${m.delta} pts)`);
  const losses = metricDifferences
    .filter((m) => m.delta < 0)
    .map((m) => `${m.label} (${m.delta} pts)`);

  const majorTradeOffs: string[] = [
    gains.length > 0
      ? `Counterfactual upside under ${alternativeOption.title}: ${gains.join(', ')}.`
      : `No KPI outperformed your baseline path under ${alternativeOption.title}.`,
    losses.length > 0
      ? `Counterfactual downside under ${alternativeOption.title}: ${losses.join(', ')}.`
      : `No KPI declined relative to your baseline path under ${alternativeOption.title}.`,
    `Overall stability delta: ${
      simAlt.company.stabilityIndex - simActual.company.stabilityIndex >= 0 ? '+' : ''
    }${simAlt.company.stabilityIndex - simActual.company.stabilityIndex} points (${simActual.company.stabilityIndex} vs ${simAlt.company.stabilityIndex}).`,
  ];

  const altEventsCount = simAlt.history.events.length;
  const actualEventsCount = simActual.history.events.length;
  if (altEventsCount !== actualEventsCount) {
    majorTradeOffs.push(
      `Triggered crisis events changed from ${actualEventsCount} (actual) to ${altEventsCount} (simulated counterfactual).`
    );
  }

  const explanation = `Simulating "${alternativeOption.title}" instead of "${actualOption.title}" in Stage ${stageToCompare} shifts overall company stability from ${simActual.company.stabilityIndex}/100 to ${simAlt.company.stabilityIndex}/100. Because consequence rules compound baseline vulnerabilities, early choices reshape downstream stakeholder trust and crisis triggers.`;

  return {
    stageCompared: stageToCompare,
    actualOption,
    alternativeOption,
    actualFinalKpis,
    alternativeFinalKpis,
    metricDifferences,
    actualStability: simActual.company.stabilityIndex,
    alternativeStability: simAlt.company.stabilityIndex,
    actualTrend: simActual.company.kpiHistory,
    alternativeTrend: simAlt.company.kpiHistory,
    stakeholderComparison,
    majorTradeOffs,
    explanation,
  };
}

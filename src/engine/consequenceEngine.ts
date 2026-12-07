import { KPI_META } from '../data/scenario';
import {
  ButterflyChainNode,
  CrisisSeverity,
  DecisionOption,
  KPIKey,
  KPIValues,
  Stakeholder,
  StakeholderId,
  StakeholderStance,
} from '../types/simulation';

export const KPI_KEYS: KPIKey[] = [
  'financialHealth',
  'employeeTrust',
  'customerSatisfaction',
  'brandReputation',
  'operationalEfficiency',
];

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function computeStabilityIndex(kpis: KPIValues): number {
  const weighted =
    kpis.financialHealth * 0.24 +
    kpis.employeeTrust * 0.2 +
    kpis.customerSatisfaction * 0.2 +
    kpis.brandReputation * 0.16 +
    kpis.operationalEfficiency * 0.2;
  return clampScore(weighted);
}

export function computeCrisisSeverity(
  stabilityIndex: number,
  kpis: KPIValues
): CrisisSeverity {
  const minKpi = Math.min(...KPI_KEYS.map((k) => kpis[k]));
  if (stabilityIndex < 42 || minKpi < 30) {
    return 'critical';
  }
  if (stabilityIndex < 54 || minKpi < 42) {
    return 'severe';
  }
  if (stabilityIndex < 68 || minKpi < 54) {
    return 'elevated';
  }
  return 'contained';
}

export function deriveStanceFromTrust(trust: number): StakeholderStance {
  if (trust >= 65) return 'supportive';
  if (trust >= 48) return 'cautious';
  if (trust >= 35) return 'concerned';
  return 'critical';
}

export interface ConsequenceResult {
  nextKpis: KPIValues;
  appliedDeltas: KPIValues;
  explanations: Record<KPIKey, string>;
  nextStakeholders: Record<StakeholderId, Stakeholder>;
  butterflyNode: Omit<ButterflyChainNode, 'triggeredCrisis' | 'decisionId'>;
  outcomeSummary: string;
}

/**
 * Deterministic Business Consequence Engine.
 * Calculates bounded KPI transitions (0-100) using transparent option rules
 * plus state-dependent compounding modifiers.
 */
export function applyDecisionConsequences(params: {
  currentKpis: KPIValues;
  stakeholders: Record<StakeholderId, Stakeholder>;
  option: DecisionOption;
  hourAfterDecision: number;
}): ConsequenceResult {
  const { currentKpis, stakeholders, option, hourAfterDecision } = params;

  // Compute transparent state-dependent modifiers
  const modifiers: KPIValues = {
    financialHealth: 0,
    employeeTrust: 0,
    customerSatisfaction: 0,
    brandReputation: 0,
    operationalEfficiency: 0,
  };
  const modifierNotes: Partial<Record<KPIKey, string>> = {};

  // Rule 1: Compounding workforce friction if trust is already fragile during rapid automation
  if (currentKpis.employeeTrust < 46 && option.kpiDeltas.employeeTrust < 0) {
    modifiers.employeeTrust -= 4;
    modifiers.operationalEfficiency -= 3;
    modifierNotes.employeeTrust = 'Compounded by low baseline workforce trust (<46).';
    modifierNotes.operationalEfficiency = 'Store/hub slowdown dampened efficiency upside.';
  }

  // Rule 2: Compounding financial drag if liquidity is weak and option increases spend
  if (currentKpis.financialHealth < 46 && option.kpiDeltas.financialHealth < 0) {
    modifiers.financialHealth -= 3;
    modifierNotes.financialHealth = 'Amplified margin sensitivity due to weak liquidity (<46).';
  }

  // Rule 3: High employee trust boosts customer service delivery on balanced/phased moves
  if (currentKpis.employeeTrust >= 60 && option.kpiDeltas.customerSatisfaction > 0) {
    modifiers.customerSatisfaction += 2;
    modifierNotes.customerSatisfaction = 'Boosted by engaged frontline staff (>=60 trust).';
  }

  // Rule 4: Fragile operations dampen aggressive customer or margin ambitions
  if (currentKpis.operationalEfficiency < 42 && option.kpiDeltas.operationalEfficiency > 10) {
    modifiers.operationalEfficiency -= 3;
    modifierNotes.operationalEfficiency = 'Legacy ERP bottlenecks trimmed initial rollout velocity.';
  }

  const nextKpis = {} as KPIValues;
  const appliedDeltas = {} as KPIValues;
  const explanations = {} as Record<KPIKey, string>;

  for (const key of KPI_KEYS) {
    const rawDelta = option.kpiDeltas[key] + modifiers[key];
    const nextVal = clampScore(currentKpis[key] + rawDelta);
    const actualDelta = nextVal - currentKpis[key];
    nextKpis[key] = nextVal;
    appliedDeltas[key] = actualDelta;

    const sign = actualDelta >= 0 ? `+${actualDelta}` : `${actualDelta}`;
    const note = modifierNotes[key] ? ` ${modifierNotes[key]}` : '';
    explanations[key] = `${option.title} shifted ${KPI_META[key].label} by ${sign} pts (${currentKpis[key]} → ${nextVal}).${note}`;
  }

  const nextStakeholders = {} as Record<StakeholderId, Stakeholder>;
  const reactionMap = new Map(
    option.stakeholderReactions.map((r) => [r.stakeholderId, r])
  );

  const stakeholderReactions: ButterflyChainNode['stakeholderReactions'] = [];

  (Object.keys(stakeholders) as StakeholderId[]).forEach((id) => {
    const prev = stakeholders[id];
    const trustDelta = option.stakeholderTrustDeltas[id] ?? 0;
    const nextTrust = clampScore(prev.trustLevel + trustDelta);
    const actualTrustDelta = nextTrust - prev.trustLevel;
    const reactionEntry = reactionMap.get(id);
    const nextStance = deriveStanceFromTrust(nextTrust);

    const updatedStatement =
      reactionEntry?.reaction ?? prev.latestStatement;

    nextStakeholders[id] = {
      ...prev,
      previousTrustLevel: prev.trustLevel,
      trustLevel: nextTrust,
      stance: nextStance,
      latestStatement: updatedStatement,
      currentPosition:
        nextStance === 'critical'
          ? `Escalating urgent objections following ${option.title}.`
          : nextStance === 'concerned'
          ? `Monitoring trade-offs from ${option.title} with heightened caution.`
          : nextStance === 'supportive'
          ? `Aligned with ${option.title}; tracking milestone delivery.`
          : prev.currentPosition,
    };

    stakeholderReactions.push({
      stakeholderId: id,
      name: prev.name,
      role: prev.role,
      trustDelta: actualTrustDelta,
      newTrust: nextTrust,
      reaction: updatedStatement,
    });
  });

  const kpiChanges = KPI_KEYS.map((key) => ({
    key,
    label: KPI_META[key].label,
    delta: appliedDeltas[key],
    newValue: nextKpis[key],
    reason: explanations[key],
  }));

  const butterflyNode: Omit<ButterflyChainNode, 'triggeredCrisis' | 'decisionId'> = {
    id: `bf-${option.id}-h${hourAfterDecision}`,
    decisionTitle: option.title,
    optionCode: option.code,
    stage: option.stage,
    hour: hourAfterDecision,
    directConsequences: option.butterflyDirectEffects,
    kpiChanges,
    stakeholderReactions,
  };

  const positiveMoves = kpiChanges
    .filter((k) => k.delta > 0)
    .map((k) => `${k.label} (+${k.delta})`)
    .join(', ');
  const negativeMoves = kpiChanges
    .filter((k) => k.delta < 0)
    .map((k) => `${k.label} (${k.delta})`)
    .join(', ');

  const outcomeSummary = `${option.title} enacted at Hour ${hourAfterDecision}. Gains: ${
    positiveMoves || 'None'
  }. Trade-offs: ${negativeMoves || 'None'}.`;

  return {
    nextKpis,
    appliedDeltas,
    explanations,
    nextStakeholders,
    butterflyNode,
    outcomeSummary,
  };
}

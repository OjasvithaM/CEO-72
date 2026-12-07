import { getOptionById, getOptionsForStage } from '../data/decisionOptions';
import { INITIAL_NEWS_FEED, STAGE_METADATA } from '../data/scenario';
import { INITIAL_STAKEHOLDERS } from '../data/stakeholders';
import {
  ButterflyChainNode,
  CompanyState,
  CustomScenario,
  Decision,
  DecisionOption,
  KPIKey,
  KPIValues,
  PersistenceMode,
  ScenarioStageMeta,
  SimulationEvent,
  SimulationSession,
  SimulationStage,
  Stakeholder,
  StakeholderId,
} from '../types/simulation';
import {
  applyDecisionConsequences,
  clampScore,
  computeCrisisSeverity,
  computeStabilityIndex,
  deriveStanceFromTrust,
  KPI_KEYS,
} from './consequenceEngine';
import { applyEventResolution, evaluateTriggeredEvents } from './eventEngine';

export const INITIAL_KPI_VALUES: KPIValues = {
  financialHealth: 48,
  employeeTrust: 52,
  customerSatisfaction: 56,
  brandReputation: 54,
  operationalEfficiency: 44,
};

export function getSessionStageMetadata(
  session: SimulationSession,
  stage: SimulationStage
): ScenarioStageMeta {
  return session.activeScenario?.stageMetadata?.[stage] ?? STAGE_METADATA[stage];
}

export function getSessionDecisionOptions(
  session: SimulationSession,
  stage: SimulationStage
): DecisionOption[] {
  if (session.activeScenario?.decisionOptions?.length) {
    const filtered = session.activeScenario.decisionOptions.filter((o) => o.stage === stage);
    if (filtered.length > 0) return filtered;
  }
  return getOptionsForStage(stage);
}

export function getSessionOptionById(
  session: SimulationSession,
  optionId: string
): DecisionOption | undefined {
  if (session.activeScenario?.decisionOptions?.length) {
    const match = session.activeScenario.decisionOptions.find((o) => o.id === optionId);
    if (match) return match;
  }
  return getOptionById(optionId);
}

export function deriveStageFromHoursElapsed(hoursElapsed: number): SimulationStage {
  if (hoursElapsed < 24) return 1;
  if (hoursElapsed < 48) return 2;
  return 3;
}

export function buildCrisisSummary(
  company: Pick<CompanyState, 'stage' | 'stabilityIndex' | 'crisisSeverity' | 'hoursRemaining' | 'kpis'>,
  stageMetaMap: Record<SimulationStage, ScenarioStageMeta> = STAGE_METADATA
): string {
  const { stage, stabilityIndex, crisisSeverity, hoursRemaining, kpis } = company;
  const lowestKey = KPI_KEYS.reduce((minKey, key) =>
    kpis.values[key] < kpis.values[minKey] ? key : minKey
  , KPI_KEYS[0]);

  const lowestLabelMap: Record<KPIKey, string> = {
    financialHealth: 'Financial Health',
    employeeTrust: 'Employee Trust',
    customerSatisfaction: 'Customer Satisfaction',
    brandReputation: 'Brand Reputation',
    operationalEfficiency: 'Operational Efficiency',
  };

  if (hoursRemaining === 0) {
    return `72-hour mandate complete with ${stabilityIndex}/100 overall stability (${crisisSeverity} risk posture). Primary watch area: ${lowestLabelMap[lowestKey]} (${kpis.values[lowestKey]}/100).`;
  }

  return `${stageMetaMap[stage].title}: Company stability stands at ${stabilityIndex}/100 (${crisisSeverity} alert) with ${hoursRemaining}h remaining. Highest immediate pressure sits on ${lowestLabelMap[lowestKey]} (${kpis.values[lowestKey]}/100).`;
}

export function createInitialSession(
  persistenceMode: PersistenceMode = 'local_demo',
  ceoName = 'Arjun Vardhan',
  customScenario?: CustomScenario,
  assignmentId?: string
): SimulationSession {
  const now = new Date().toISOString();
  const isCustom = Boolean(customScenario && customScenario.id !== 'bharatnext-retail');
  const initialKpis: KPIValues = isCustom && customScenario
    ? { ...customScenario.initialKpis }
    : { ...INITIAL_KPI_VALUES };
  const stabilityIndex = computeStabilityIndex(initialKpis);
  const crisisSeverity = computeCrisisSeverity(stabilityIndex, initialKpis);

  const stageMap =
    isCustom && customScenario ? customScenario.stageMetadata : STAGE_METADATA;

  const company: CompanyState = {
    companyName: isCustom && customScenario ? customScenario.companyName : 'BharatNext Retail',
    industry:
      isCustom && customScenario
        ? customScenario.industry
        : 'Omnichannel Retail & Consumer Commerce',
    headquarters:
      isCustom && customScenario ? customScenario.headquarters : 'Bengaluru, India',
    revenueScale:
      isCustom && customScenario ? customScenario.revenueScale : '₹4,200 Cr Annualised',
    employeesCount:
      isCustom && customScenario ? customScenario.employeesCount : 18400,
    storesCount:
      isCustom && customScenario ? customScenario.storesOrSitesCount : 320,
    stage: 1,
    hoursRemaining: 72,
    hoursElapsed: 0,
    status: 'active',
    stabilityIndex,
    crisisSeverity,
    crisisSummary: '',
    kpis: {
      values: { ...initialKpis },
      previous: { ...initialKpis },
      explanations:
        isCustom && customScenario
          ? { ...customScenario.kpiExplanations }
          : {
              financialHealth: 'Margin compression (-340 bps YoY) from rising fulfilment costs.',
              employeeTrust: 'Store & hub staff anxious over unannounced AI automation rumours.',
              customerSatisfaction: 'Metro delivery lag eroding repeat loyalty checkout scores.',
              brandReputation: 'Mixed media coverage ahead of the 72-hour board turnaround.',
              operationalEfficiency: 'Fragmented legacy ERP causing 68% hub picking utilisation.',
            },
    },
    kpiHistory: [
      {
        hour: 0,
        label: 'Hr 0',
        ...initialKpis,
        stabilityIndex,
      },
    ],
  };
  company.crisisSummary = buildCrisisSummary(company, stageMap);

  const sourceStakeholders =
    isCustom && customScenario ? customScenario.stakeholders : INITIAL_STAKEHOLDERS;

  const stakeholdersCopy: Record<StakeholderId, Stakeholder> = {
    investor: { ...sourceStakeholders.investor, priorities: [...sourceStakeholders.investor.priorities] },
    employee: { ...sourceStakeholders.employee, priorities: [...sourceStakeholders.employee.priorities] },
    customer: { ...sourceStakeholders.customer, priorities: [...sourceStakeholders.customer.priorities] },
    operations: { ...sourceStakeholders.operations, priorities: [...sourceStakeholders.operations.priorities] },
  };

  const initialNews =
    isCustom && customScenario && customScenario.initialNewsFeed.length > 0
      ? [...customScenario.initialNewsFeed]
      : [...INITIAL_NEWS_FEED];

  return {
    id: `session-${Date.now()}`,
    createdAt: now,
    updatedAt: now,
    ceoName,
    persistenceMode,
    scenarioId: customScenario?.id ?? 'bharatnext-retail',
    activeScenario: isCustom ? customScenario : undefined,
    assignmentId,
    negotiationOutcomes: [],
    company,
    stakeholders: stakeholdersCopy,
    history: {
      decisions: [],
      events: [],
      butterflyChains: [],
      boardroomLogs: [],
      newsFeed: initialNews,
    },
    pendingDecisionStage: 1,
    unreadNotifications: initialNews.length,
  };
}

/**
 * Executes a strategic CEO decision for the current pending stage.
 * Updates KPIs deterministically, advances timeline to next 24h milestone,
 * evaluates connected crisis events, and appends Butterfly Effect trace.
 */
export function executeDecision(
  session: SimulationSession,
  optionOrId: DecisionOption | string
): SimulationSession {
  const option =
    typeof optionOrId === 'string'
      ? getSessionOptionById(session, optionOrId)
      : optionOrId;
  if (!option) {
    throw new Error(`Unknown decision option: ${String(optionOrId)}`);
  }

  if (session.company.status === 'completed') {
    return session;
  }

  // Advance simulated clock to at least the end of the decision's stage window (24, 48, or 72)
  const targetMilestoneHour = Math.min(72, option.stage * 24);
  const nextHoursElapsed = Math.max(
    session.company.hoursElapsed + Math.min(option.estimatedTimeHours, 24),
    targetMilestoneHour
  );
  const clampedHoursElapsed = Math.min(72, nextHoursElapsed);
  const nextHoursRemaining = Math.max(0, 72 - clampedHoursElapsed);
  const nextStage: SimulationStage =
    clampedHoursElapsed >= 72
      ? 3
      : clampedHoursElapsed >= 48
      ? 3
      : clampedHoursElapsed >= 24
      ? 2
      : 1;

  const kpiBefore = { ...session.company.kpis.values };

  // 1. Apply deterministic decision consequences
  const consequence = applyDecisionConsequences({
    currentKpis: kpiBefore,
    stakeholders: session.stakeholders,
    option,
    hourAfterDecision: clampedHoursElapsed,
  });

  // 2. Evaluate connected adaptive crisis events
  const eventEval = evaluateTriggeredEvents({
    kpis: consequence.nextKpis,
    stage: nextStage,
    hoursElapsed: clampedHoursElapsed,
    existingEvents: session.history.events,
    lastOptionId: option.id,
    customEventRules: session.activeScenario?.eventRules,
  });

  const finalKpis = eventEval.kpisAfterEvents;
  const mergedExplanations: Record<KPIKey, string> = { ...consequence.explanations };
  for (const key of KPI_KEYS) {
    if (eventEval.explanations[key]) {
      mergedExplanations[key] = `${mergedExplanations[key]} ${eventEval.explanations[key]}`;
    }
  }

  const nextStability = computeStabilityIndex(finalKpis);
  const nextSeverity = computeCrisisSeverity(nextStability, finalKpis);
  const isCompleted = clampedHoursElapsed >= 72 || option.stage === 3;

  const decisionId = `dec-s${option.stage}-h${clampedHoursElapsed}`;
  const primaryTriggeredEvent = eventEval.newEvents[0] ?? null;

  const butterflyNode: ButterflyChainNode = {
    ...consequence.butterflyNode,
    sourceType: 'decision',
    decisionId,
    triggeredCrisis: primaryTriggeredEvent
      ? {
          eventId: primaryTriggeredEvent.id,
          title: primaryTriggeredEvent.title,
          severity: primaryTriggeredEvent.severity,
          reason: primaryTriggeredEvent.triggerReason,
        }
      : null,
  };

  const decisionRecord: Decision = {
    decisionId,
    stage: option.stage,
    hourMade: clampedHoursElapsed,
    option,
    outcomeSummary: consequence.outcomeSummary,
    kpiBefore,
    kpiAfter: finalKpis,
    appliedDeltas: consequence.appliedDeltas,
    triggeredEvents: eventEval.newEvents.map((e) => e.id),
  };

  const decisionNews = {
    id: `news-${decisionId}`,
    hour: clampedHoursElapsed,
    stage: option.stage,
    headline: `CEO Directive Confirmed: ${option.title}`,
    source: `${session.company.companyName} Executive Dispatch`,
    tone: (nextStability >= 58 ? 'positive' : 'warning') as 'positive' | 'warning',
    summary: consequence.outcomeSummary,
  };

  const stageMap = session.activeScenario?.stageMetadata ?? STAGE_METADATA;

  const nextCompany: CompanyState = {
    ...session.company,
    stage: isCompleted ? 3 : nextStage,
    hoursElapsed: isCompleted ? 72 : clampedHoursElapsed,
    hoursRemaining: isCompleted ? 0 : nextHoursRemaining,
    status: isCompleted ? 'completed' : 'active',
    stabilityIndex: nextStability,
    crisisSeverity: nextSeverity,
    kpis: {
      values: finalKpis,
      previous: kpiBefore,
      explanations: mergedExplanations,
    },
    kpiHistory: [
      ...session.company.kpiHistory,
      {
        hour: isCompleted ? 72 : clampedHoursElapsed,
        label: `Hr ${isCompleted ? 72 : clampedHoursElapsed}`,
        ...finalKpis,
        stabilityIndex: nextStability,
      },
    ],
    crisisSummary: '',
  };
  nextCompany.crisisSummary = buildCrisisSummary(nextCompany, stageMap);

  const nextPendingStage: SimulationStage | null = isCompleted
    ? null
    : ((option.stage + 1) as SimulationStage);

  return {
    ...session,
    updatedAt: new Date().toISOString(),
    company: nextCompany,
    stakeholders: consequence.nextStakeholders,
    history: {
      ...session.history,
      decisions: [...session.history.decisions, decisionRecord],
      events: [...session.history.events, ...eventEval.newEvents],
      butterflyChains: [...session.history.butterflyChains, butterflyNode],
      newsFeed: [decisionNews, ...eventEval.newsItems, ...session.history.newsFeed],
    },
    pendingDecisionStage: nextPendingStage,
    unreadNotifications: session.unreadNotifications + 1 + eventEval.newEvents.length,
  };
}

/**
 * Resolves an active crisis event via a deliberate Crisis Room intervention,
 * advancing simulated time cleanly and recording the operational outcome.
 */
export function resolveCrisisEvent(
  session: SimulationSession,
  eventId: string,
  actionId: string
): SimulationSession {
  const targetEvent = session.history.events.find((e) => e.id === eventId);
  if (!targetEvent || targetEvent.isResolved || session.company.status === 'completed') {
    return session;
  }

  const prevKpis = { ...session.company.kpis.values };
  const resolution = applyEventResolution({
    event: targetEvent,
    actionId,
    currentKpis: prevKpis,
    stakeholders: session.stakeholders,
  });

  // Cap tactical event resolution before 72 if final Stage 3 decision is still pending
  const maxAllowedHour =
    session.pendingDecisionStage !== null ? 68 : 72;
  const nextHoursElapsed = Math.min(
    maxAllowedHour,
    session.company.hoursElapsed + resolution.hoursCost
  );
  const nextHoursRemaining = Math.max(0, 72 - nextHoursElapsed);
  const nextStage = deriveStageFromHoursElapsed(nextHoursElapsed);

  const nextStability = computeStabilityIndex(resolution.nextKpis);
  const nextSeverity = computeCrisisSeverity(nextStability, resolution.nextKpis);

  const nextExplanations: Record<KPIKey, string> = {
    ...session.company.kpis.explanations,
  };
  for (const key of KPI_KEYS) {
    const diff = resolution.nextKpis[key] - prevKpis[key];
    if (diff !== 0) {
      nextExplanations[key] = `Crisis response (${targetEvent.title}) shifted score by ${
        diff >= 0 ? `+${diff}` : diff
      } pts.`;
    }
  }

  const updatedEvents: SimulationEvent[] = session.history.events.map((ev) =>
    ev.id === eventId ? resolution.resolvedEvent : ev
  );

  const bulletin = {
    id: `news-res-${eventId}`,
    hour: nextHoursElapsed,
    stage: nextStage,
    headline: `Intervention Executed: ${targetEvent.title}`,
    source: 'Crisis Room Log',
    tone: 'positive' as const,
    summary: resolution.outcomeNote,
  };

  const nextCompany: CompanyState = {
    ...session.company,
    stage: Math.max(session.company.stage, nextStage) as SimulationStage,
    hoursElapsed: nextHoursElapsed,
    hoursRemaining: nextHoursRemaining,
    stabilityIndex: nextStability,
    crisisSeverity: nextSeverity,
    kpis: {
      values: resolution.nextKpis,
      previous: prevKpis,
      explanations: nextExplanations,
    },
    kpiHistory: [
      ...session.company.kpiHistory,
      {
        hour: nextHoursElapsed,
        label: `Hr ${nextHoursElapsed}`,
        ...resolution.nextKpis,
        stabilityIndex: nextStability,
      },
    ],
    crisisSummary: '',
  };
  nextCompany.crisisSummary = buildCrisisSummary(nextCompany);

  return {
    ...session,
    updatedAt: new Date().toISOString(),
    company: nextCompany,
    stakeholders: resolution.nextStakeholders,
    history: {
      ...session.history,
      events: updatedEvents,
      newsFeed: [bulletin, ...session.history.newsFeed],
    },
    unreadNotifications: session.unreadNotifications + 1,
  };
}

/**
 * Deliberate Crisis Room tactical step: advances simulated clock by 4h
 * for an operational check-in or stakeholder alignment briefing.
 */
export function runTacticalBriefingStep(
  session: SimulationSession,
  focusArea: 'operations' | 'workforce' | 'customer' | 'investor'
): SimulationSession {
  if (session.company.status === 'completed') return session;

  const maxAllowedHour = session.pendingDecisionStage !== null ? 68 : 72;
  const nextHoursElapsed = Math.min(maxAllowedHour, session.company.hoursElapsed + 4);
  if (nextHoursElapsed === session.company.hoursElapsed) return session;

  const prevKpis = { ...session.company.kpis.values };
  const nextKpis: KPIValues = { ...prevKpis };
  const nextStakeholders = { ...session.stakeholders };

  const adjustments: Record<
    typeof focusArea,
    { kpi: KPIKey; delta: number; stakeholder: StakeholderId; note: string }
  > = {
    operations: {
      kpi: 'operationalEfficiency',
      delta: 2,
      stakeholder: 'operations',
      note: '4-hour supply-chain hub telemetry sweep cleared priority routing exceptions.',
    },
    workforce: {
      kpi: 'employeeTrust',
      delta: 2,
      stakeholder: 'employee',
      note: '4-hour floor-manager listening session improved shift transparency.',
    },
    customer: {
      kpi: 'customerSatisfaction',
      delta: 2,
      stakeholder: 'customer',
      note: '4-hour checkout audit resolved top storefront service friction points.',
    },
    investor: {
      kpi: 'financialHealth',
      delta: 2,
      stakeholder: 'investor',
      note: '4-hour working-capital audit identified immediate inventory carrying savings.',
    },
  };

  const adj = adjustments[focusArea];
  nextKpis[adj.kpi] = clampScore(nextKpis[adj.kpi] + adj.delta);
  const s = nextStakeholders[adj.stakeholder];
  const nextTrust = clampScore(s.trustLevel + 3);
  nextStakeholders[adj.stakeholder] = {
    ...s,
    previousTrustLevel: s.trustLevel,
    trustLevel: nextTrust,
    stance: deriveStanceFromTrust(nextTrust),
  };

  const nextStage = Math.max(
    session.company.stage,
    deriveStageFromHoursElapsed(nextHoursElapsed)
  ) as SimulationStage;

  const eventEval = evaluateTriggeredEvents({
    kpis: nextKpis,
    stage: nextStage,
    hoursElapsed: nextHoursElapsed,
    existingEvents: session.history.events,
  });

  const finalKpis = eventEval.kpisAfterEvents;
  const nextStability = computeStabilityIndex(finalKpis);
  const nextSeverity = computeCrisisSeverity(nextStability, finalKpis);

  const nextCompany: CompanyState = {
    ...session.company,
    stage: nextStage,
    hoursElapsed: nextHoursElapsed,
    hoursRemaining: Math.max(0, 72 - nextHoursElapsed),
    stabilityIndex: nextStability,
    crisisSeverity: nextSeverity,
    kpis: {
      values: finalKpis,
      previous: prevKpis,
      explanations: {
        ...session.company.kpis.explanations,
        [adj.kpi]: adj.note,
      },
    },
    kpiHistory: [
      ...session.company.kpiHistory,
      {
        hour: nextHoursElapsed,
        label: `Hr ${nextHoursElapsed}`,
        ...finalKpis,
        stabilityIndex: nextStability,
      },
    ],
    crisisSummary: '',
  };
  nextCompany.crisisSummary = buildCrisisSummary(nextCompany);

  const bulletin = {
    id: `news-tactical-${nextHoursElapsed}-${focusArea}`,
    hour: nextHoursElapsed,
    stage: nextStage,
    headline: `Executive Sprint (${focusArea.charAt(0).toUpperCase() + focusArea.slice(1)}) Completed`,
    source: 'Crisis Room Dispatch',
    tone: 'neutral' as const,
    summary: adj.note,
  };

  return {
    ...session,
    updatedAt: new Date().toISOString(),
    company: nextCompany,
    stakeholders: nextStakeholders,
    history: {
      ...session.history,
      events: [...session.history.events, ...eventEval.newEvents],
      newsFeed: [bulletin, ...eventEval.newsItems, ...session.history.newsFeed],
    },
    unreadNotifications: session.unreadNotifications + 1 + eventEval.newEvents.length,
  };
}

import {
  BoardroomMessage,
  DecisionOption,
  SimulationSession,
  StakeholderId,
} from '../types/simulation';

export interface BoardroomAIResponse {
  reply: string;
  stanceSummary: string;
  keyRiskHighlighted: string;
  source: 'gemini' | 'demo_fallback';
  fallbackReason?: string;
}

export interface StrategicAnalysisResponse {
  headline: string;
  strategicInsight: string;
  primaryTradeOff: string;
  recommendedWatchpoint: string;
  source: 'gemini' | 'demo_fallback';
  fallbackReason?: string;
}

function buildCompactContext(session: SimulationSession) {
  return {
    companyName: session.company.companyName,
    stage: session.company.stage,
    hoursElapsed: session.company.hoursElapsed,
    hoursRemaining: session.company.hoursRemaining,
    stabilityIndex: session.company.stabilityIndex,
    crisisSeverity: session.company.crisisSeverity,
    kpis: session.company.kpis.values,
    decisionsMade: session.history.decisions.map((d) => ({
      stage: d.stage,
      hour: d.hourMade,
      title: d.option.title,
      summary: d.outcomeSummary,
    })),
    activeCrises: session.history.events
      .filter((e) => !e.isResolved)
      .map((e) => ({ title: e.title, severity: e.severity, reason: e.triggerReason })),
  };
}

/**
 * Generates an honest, clearly labelled Local Demo Fallback stakeholder response
 * strictly grounded in the current simulation state when Gemini API is unavailable.
 */
export function buildLocalDemoBoardroomReply(
  session: SimulationSession,
  stakeholderId: StakeholderId,
  userMessage: string,
  fallbackReason: string
): BoardroomAIResponse {
  const stakeholder = session.stakeholders[stakeholderId];
  const { kpis, stage, hoursRemaining } = session.company;
  const lastDecision = session.history.decisions[session.history.decisions.length - 1];
  const activeCrises = session.history.events.filter((e) => !e.isResolved);

  const decisionRef = lastDecision
    ? `Following your Stage ${lastDecision.stage} move (${lastDecision.option.title}), `
    : `At Hour ${session.company.hoursElapsed} with ${hoursRemaining}h left in our board mandate, `;

  const qLower = userMessage.toLowerCase();

  let reply = '';
  let keyRiskHighlighted = stakeholder.mainConcern;

  if (stakeholderId === 'investor') {
    const focus =
      kpis.values.financialHealth < 50
        ? `Financial Health sits at ${kpis.values.financialHealth}/100, which leaves minimal room for unhedged operating overhead.`
        : `Financial Health is at ${kpis.values.financialHealth}/100, and Operational Efficiency at ${kpis.values.operationalEfficiency}/100.`;
    reply = `${decisionRef}${focus} ${
      qLower.includes('risk') || qLower.includes('margin')
        ? 'The capital risk is paying upfront capex without locking in store-level productivity gains within two quarters.'
        : 'Horizon Capital expects any workforce or customer spend to pair with clear working-capital milestones.'
    }`;
    keyRiskHighlighted = `EBITDA compression risk at ${kpis.values.financialHealth}/100 Financial Health`;
  } else if (stakeholderId === 'employee') {
    const focus = `Employee Trust is currently ${kpis.values.employeeTrust}/100 across 18,400 associates.`;
    reply = `${decisionRef}${focus} ${
      activeCrises.some((c) => c.category === 'workforce')
        ? 'Store supervisors are actively requesting formal reskilling commitments before any new shift software goes live.'
        : 'Associates will back operational modernisation if retraining is funded upfront and transitions are transparent.'
    }`;
    keyRiskHighlighted = `Frontline attrition & hub slowdown risk (${kpis.values.employeeTrust}/100 trust)`;
  } else if (stakeholderId === 'customer') {
    const focus = `Customer Satisfaction stands at ${kpis.values.customerSatisfaction}/100 and Brand Reputation at ${kpis.values.brandReputation}/100.`;
    reply = `${decisionRef}${focus} ${
      qLower.includes('privacy') || qLower.includes('data')
        ? 'Shoppers need explicit consent controls for any camera analytics or personalised loyalty tracking.'
        : 'Replacing human help desks too quickly risks alienating multi-generational family shoppers in Tier-1 and Tier-2 stores.'
    }`;
    keyRiskHighlighted = `Privacy & service-quality churn (${kpis.values.customerSatisfaction}/100 CSAT)`;
  } else {
    const focus = `Operational Efficiency is ${kpis.values.operationalEfficiency}/100 across 14 regional hubs and 320 stores.`;
    reply = `${decisionRef}${focus} ${
      stage === 1
        ? 'Our priority is sequencing ERP clean-up before wide deployment so weekend fulfilment does not stall.'
        : 'My engineering leads need stable integration windows rather than abrupt policy reversals.'
    }`;
    keyRiskHighlighted = `ERP integration & hub latency (${kpis.values.operationalEfficiency}/100 efficiency)`;
  }

  return {
    reply,
    stanceSummary: `${stakeholder.stance.toUpperCase()} · Trust ${stakeholder.trustLevel}/100`,
    keyRiskHighlighted,
    source: 'demo_fallback',
    fallbackReason,
  };
}

export async function askBoardroomStakeholder(params: {
  session: SimulationSession;
  stakeholderId: StakeholderId;
  userMessage: string;
  conversationHistory: BoardroomMessage[];
  forceDemoMode?: boolean;
}): Promise<BoardroomAIResponse> {
  const { session, stakeholderId, userMessage, conversationHistory, forceDemoMode } = params;
  const stakeholder = session.stakeholders[stakeholderId];

  if (forceDemoMode) {
    return buildLocalDemoBoardroomReply(
      session,
      stakeholderId,
      userMessage,
      'Local Demo Mode enabled in Settings.'
    );
  }

  try {
    const res = await fetch('/api/ai/boardroom', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stakeholderId,
        userMessage,
        stakeholderProfile: {
          name: stakeholder.name,
          role: stakeholder.role,
          organisation: stakeholder.organisation,
          personality: stakeholder.personality,
          communicationStyle: stakeholder.communicationStyle,
          priorities: stakeholder.priorities,
          trustLevel: stakeholder.trustLevel,
          stance: stakeholder.stance,
        },
        simulationContext: buildCompactContext(session),
        conversationHistory: conversationHistory.map((m) => ({
          sender: m.sender,
          content: m.content,
        })),
      }),
    });

    const json = await res.json();
    if (!res.ok || !json.ok || !json.data?.reply) {
      return buildLocalDemoBoardroomReply(
        session,
        stakeholderId,
        userMessage,
        json.error || `AI endpoint returned ${res.status}`
      );
    }

    return {
      reply: json.data.reply,
      stanceSummary: json.data.stanceSummary,
      keyRiskHighlighted: json.data.keyRiskHighlighted,
      source: 'gemini',
    };
  } catch (err) {
    return buildLocalDemoBoardroomReply(
      session,
      stakeholderId,
      userMessage,
      err instanceof Error ? err.message : 'Network error reaching AI backend.'
    );
  }
}

export async function requestStrategicAnalysis(params: {
  session: SimulationSession;
  analysisType: 'decision_option' | 'crisis_briefing' | 'leadership_summary';
  option?: DecisionOption;
  forceDemoMode?: boolean;
}): Promise<StrategicAnalysisResponse> {
  const { session, analysisType, option, forceDemoMode } = params;

  const buildLocalAnalysis = (reason: string): StrategicAnalysisResponse => {
    if (analysisType === 'decision_option' && option) {
      return {
        headline: `Deterministic Trade-Off Brief: ${option.title}`,
        strategicInsight: `${option.shortTermImplications} ${option.longTermImplications}`,
        primaryTradeOff: `Benefits: ${option.expectedBenefits[0]} vs Risk: ${option.potentialRisks[0]}`,
        recommendedWatchpoint: option.implementationConsiderations,
        source: 'demo_fallback',
        fallbackReason: reason,
      };
    }
    return {
      headline: `Stage ${session.company.stage} Executive Situation Brief`,
      strategicInsight: session.company.crisisSummary,
      primaryTradeOff:
        'Balancing near-term EBITDA discipline against frontline workforce stability and shopper data trust.',
      recommendedWatchpoint:
        session.history.events.find((e) => !e.isResolved)?.triggerReason ??
        'Monitor KPI thresholds at 46 pts before confirming your next directive.',
      source: 'demo_fallback',
      fallbackReason: reason,
    };
  };

  if (forceDemoMode) {
    return buildLocalAnalysis('Local Demo Mode enabled in Settings.');
  }

  try {
    const res = await fetch('/api/ai/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        analysisType,
        targetTitle: option ? `${option.code}. ${option.title}` : `Stage ${session.company.stage} Overview`,
        simulationContext: {
          ...buildCompactContext(session),
          candidateOption: option
            ? {
                title: option.title,
                description: option.description,
                kpiDeltas: option.kpiDeltas,
                risks: option.potentialRisks,
                benefits: option.expectedBenefits,
              }
            : undefined,
        },
      }),
    });

    const json = await res.json();
    if (!res.ok || !json.ok || !json.data) {
      return buildLocalAnalysis(json.error || `AI endpoint returned ${res.status}`);
    }

    return {
      ...json.data,
      source: 'gemini',
    };
  } catch (err) {
    return buildLocalAnalysis(
      err instanceof Error ? err.message : 'Network error reaching AI backend.'
    );
  }
}

import {
  LeadershipAssessment,
  LeadershipDimension,
  SimulationSession,
  StakeholderId,
} from '../types/simulation';
import { clampScore } from './consequenceEngine';

/**
 * Generates an evidence-based Leadership Intelligence Passport strictly grounded
 * in actual recorded decisions, resolved events, stakeholder consultations, and KPI balance.
 */
export function generateLeadershipAssessment(
  session: SimulationSession
): LeadershipAssessment {
  const { decisions, events, boardroomLogs } = session.history;
  const { kpis, stabilityIndex } = session.company;
  const hasSufficientEvidence = decisions.length > 0;

  if (!hasSufficientEvidence) {
    return {
      hasSufficientEvidence: false,
      overallScore: 0,
      readinessTier: 'Awaiting Executive Decisions',
      executiveSummary:
        'No strategic decisions have been confirmed yet. Record at least one stage decision in the Decision Centre to generate an evidence-based Leadership Intelligence Passport.',
      dimensions: [
        {
          key: 'strategicThinking',
          label: 'Strategic Thinking',
          score: 0,
          rationale: 'Awaiting confirmed strategic directives.',
          evidence: [],
        },
        {
          key: 'ethicalDecisionMaking',
          label: 'Ethical Decision-Making',
          score: 0,
          rationale: 'Awaiting workforce and customer governance choices.',
          evidence: [],
        },
        {
          key: 'riskManagement',
          label: 'Risk Management',
          score: 0,
          rationale: 'Awaiting crisis mitigation and operational risk actions.',
          evidence: [],
        },
        {
          key: 'stakeholderAwareness',
          label: 'Stakeholder Awareness',
          score: 0,
          rationale: `Consulted ${boardroomLogs.filter((m) => m.sender === 'ceo').length} boardroom inquiries so far.`,
          evidence: [],
        },
        {
          key: 'longTermVision',
          label: 'Long-Term Vision',
          score: 0,
          rationale: 'Awaiting multi-stage strategic continuity.',
          evidence: [],
        },
      ],
      strengths: [],
      areasForImprovement: [],
      keyDecisionsSummary: [],
      recommendations: [
        'Consult stakeholders in the AI Boardroom before committing to Stage 1 automation posture.',
        'Confirm your Stage 1 strategy in the Decision Centre to unlock live leadership scoring.',
      ],
      generatedAt: new Date().toISOString(),
    };
  }

  // 1. Strategic Thinking: based on stability improvement, efficiency + financial balance
  const stabilityDelta = stabilityIndex - 51;
  const strategicBase =
    56 +
    stabilityDelta * 1.4 +
    (kpis.values.operationalEfficiency >= 55 ? 8 : 0) +
    (kpis.values.financialHealth >= 52 ? 8 : 0) +
    decisions.length * 4;
  const strategicScore = clampScore(strategicBase);

  // 2. Ethical Decision-Making: weighted by ethicalFocus of chosen options + employee/customer preservation
  const avgEthicalFocus =
    decisions.reduce((sum, d) => sum + d.option.strategicTags.ethicalFocus, 0) /
    decisions.length;
  const ethicalBase =
    avgEthicalFocus * 0.65 +
    (kpis.values.employeeTrust * 0.18 + kpis.values.customerSatisfaction * 0.17);
  const ethicalScore = clampScore(ethicalBase);

  // 3. Risk Management: resolved crises vs unresolved crises + avoiding extreme KPI collapse
  const resolvedCount = events.filter((e) => e.isResolved).length;
  const unresolvedCount = events.filter((e) => !e.isResolved).length;
  const minKpi = Math.min(
    kpis.values.financialHealth,
    kpis.values.employeeTrust,
    kpis.values.customerSatisfaction,
    kpis.values.brandReputation,
    kpis.values.operationalEfficiency
  );
  const riskBase =
    54 +
    resolvedCount * 11 -
    unresolvedCount * 9 +
    (minKpi >= 45 ? 14 : minKpi >= 35 ? 4 : -10) +
    decisions.length * 3;
  const riskScore = clampScore(riskBase);

  // 4. Stakeholder Awareness: boardroom consultations + average stakeholder trust + balanced trust spread
  const ceoQueries = boardroomLogs.filter((m) => m.sender === 'ceo');
  const uniqueStakeholdersConsulted = new Set(ceoQueries.map((m) => m.stakeholderId)).size;
  const trustValues = (Object.keys(session.stakeholders) as StakeholderId[]).map(
    (id) => session.stakeholders[id].trustLevel
  );
  const avgTrust = trustValues.reduce((a, b) => a + b, 0) / trustValues.length;
  const stakeholderScore = clampScore(
    avgTrust * 0.72 + uniqueStakeholdersConsulted * 6 + Math.min(ceoQueries.length, 4) * 2
  );

  // 5. Long-Term Vision: longTermFocus tags + brand reputation + balanced spread across 5 KPIs
  const avgLongTerm =
    decisions.reduce((sum, d) => sum + d.option.strategicTags.longTermFocus, 0) /
    decisions.length;
  const spreadPenalty =
    Math.max(
      kpis.values.financialHealth,
      kpis.values.employeeTrust,
      kpis.values.customerSatisfaction,
      kpis.values.brandReputation,
      kpis.values.operationalEfficiency
    ) - minKpi;
  const longTermScore = clampScore(
    avgLongTerm * 0.68 + kpis.values.brandReputation * 0.28 - spreadPenalty * 0.25 + 10
  );

  const dimensions: LeadershipDimension[] = [
    {
      key: 'strategicThinking',
      label: 'Strategic Thinking',
      score: strategicScore,
      rationale: `Company Stability moved from 51 to ${stabilityIndex}/100 across ${decisions.length} confirmed strategic directive(s).`,
      evidence: decisions.map(
        (d) => `Stage ${d.stage} (${d.option.title}): ${d.outcomeSummary}`
      ),
    },
    {
      key: 'ethicalDecisionMaking',
      label: 'Ethical Decision-Making',
      score: ethicalScore,
      rationale: `Average ethical governance index of ${Math.round(avgEthicalFocus)}/100; Employee Trust ${kpis.values.employeeTrust}/100 and Customer Satisfaction ${kpis.values.customerSatisfaction}/100.`,
      evidence: decisions.map(
        (d) =>
          `${d.option.title} carried an ethical weighting of ${d.option.strategicTags.ethicalFocus}/100.`
      ),
    },
    {
      key: 'riskManagement',
      label: 'Risk Management',
      score: riskScore,
      rationale: `${resolvedCount} of ${events.length} triggered crisis events resolved; lowest single KPI floor is ${minKpi}/100.`,
      evidence:
        events.length > 0
          ? events.map(
              (ev) =>
                `${ev.title}: ${ev.isResolved ? `Resolved (${ev.resolutionNote})` : 'Active unresolved risk'}`
            )
          : ['No severe threshold breaches triggered during recorded decisions.'],
    },
    {
      key: 'stakeholderAwareness',
      label: 'Stakeholder Awareness',
      score: stakeholderScore,
      rationale: `Consulted ${uniqueStakeholdersConsulted}/4 stakeholder personas in the AI Boardroom; average stakeholder trust stands at ${Math.round(avgTrust)}/100.`,
      evidence: (Object.keys(session.stakeholders) as StakeholderId[]).map(
        (id) =>
          `${session.stakeholders[id].role}: ${session.stakeholders[id].trustLevel}/100 (${session.stakeholders[id].stance})`
      ),
    },
    {
      key: 'longTermVision',
      label: 'Long-Term Vision',
      score: longTermScore,
      rationale: `Long-term capability index ${Math.round(avgLongTerm)}/100 with Brand Reputation at ${kpis.values.brandReputation}/100 and KPI spread of ${spreadPenalty} pts.`,
      evidence: decisions.map(
        (d) => `${d.option.title}: ${d.option.longTermImplications}`
      ),
    },
  ];

  const overallScore = clampScore(
    dimensions.reduce((sum, d) => sum + d.score, 0) / dimensions.length
  );

  const readinessTier =
    overallScore >= 80
      ? 'Board-Ready Turnaround Architect'
      : overallScore >= 68
      ? 'Balanced Executive Strategist'
      : overallScore >= 55
      ? 'Pragmatic Crisis Operator'
      : 'High-Friction Restructuring Posture';

  const sortedDims = [...dimensions].sort((a, b) => b.score - a.score);
  const strengths = sortedDims
    .slice(0, 2)
    .map((d) => `${d.label} (${d.score}/100): ${d.rationale}`);
  const areasForImprovement = sortedDims
    .slice(-2)
    .reverse()
    .map((d) => `${d.label} (${d.score}/100): ${d.rationale}`);

  const recommendations: string[] = [];
  if (kpis.values.financialHealth < 55) {
    recommendations.push(
      'Prioritise working-capital velocity and measurable AI payback windows to rebuild institutional investor confidence.'
    );
  }
  if (kpis.values.employeeTrust < 55) {
    recommendations.push(
      'Pair operational automation targets with funded reskilling cohorts and transparent floor-level transition compacts.'
    );
  }
  if (kpis.values.customerSatisfaction < 58) {
    recommendations.push(
      'Maintain human-assisted checkout escalation and explicit data-consent controls to protect shopper loyalty.'
    );
  }
  if (uniqueStakeholdersConsulted < 4) {
    recommendations.push(
      `Consult the remaining ${4 - uniqueStakeholdersConsulted} unvisited stakeholder(s) in the AI Boardroom before committing final directives.`
    );
  }
  if (unresolvedCount > 0) {
    recommendations.push(
      `Resolve the ${unresolvedCount} active crisis alert(s) in the Crisis Room to prevent compounding KPI drag.`
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      'Use the Butterfly Effect Lab to test counterfactual strategies and verify whether higher margin or trust equilibria were achievable.'
    );
  }

  const executiveSummary = `Across ${decisions.length} strategic decision(s) spanning ${session.company.hoursElapsed} simulated hours, you guided BharatNext Retail to a ${stabilityIndex}/100 Business Stability Index (${session.company.crisisSeverity} risk status). Your leadership profile reflects a ${readinessTier} pattern with an overall score of ${overallScore}/100.`;

  return {
    hasSufficientEvidence: true,
    overallScore,
    readinessTier,
    executiveSummary,
    dimensions,
    strengths,
    areasForImprovement,
    keyDecisionsSummary: decisions.map((d) => ({
      stage: d.stage,
      hour: d.hourMade,
      title: d.option.title,
      impactSummary: d.outcomeSummary,
    })),
    recommendations,
    generatedAt: new Date().toISOString(),
  };
}

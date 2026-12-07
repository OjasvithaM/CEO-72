import { KPI_META } from '../data/scenario';
import {
  ButterflyChainNode,
  CompanyState,
  KPIKey,
  KPIValues,
  NegotiationCategory,
  NegotiationEvaluation,
  NegotiationOutcome,
  NegotiationProposal,
  NegotiationSession,
  NegotiationStakeholderProfile,
  NegotiationStatus,
  SimulationSession,
  StakeholderId,
} from '../types/simulation';
import {
  clampScore,
  computeCrisisSeverity,
  computeStabilityIndex,
  deriveStanceFromTrust,
  KPI_KEYS,
} from './consequenceEngine';

export function buildNegotiationStakeholders(
  companyName = 'BharatNext Retail'
): Record<NegotiationCategory, NegotiationStakeholderProfile> {
  return {
    investor: {
      id: 'neg-investor',
      category: 'investor',
      name: 'Vikramaditya Mehta',
      role: 'Managing Partner (Lead Institutional Investor)',
      organisation: 'Horizon Growth Capital',
      personality: 'Analytical, impatient on cash burn, respects quantified EBITDA milestones.',
      objectives: [
        'Lock minimum +180 bps gross margin recovery commitment within 2 quarters',
        'Cap unhedged restructuring expenditure and enforce quarterly capital covenants',
      ],
      constraints: [
        'Cannot approve covenant waivers without measurable efficiency KPI targets',
        'Investment committee blocks open-ended opex subsidies',
      ],
      preferences: [
        'Phased capex tied to 90-day payback gates',
        'Joint board audit visibility on automation ROI',
      ],
      flexibility: 58,
      openingPosition: `Our capital committee expects ${companyName} to protect EBITDA covenants before approving fresh transformation capex.`,
      linkedSimulationStakeholder: 'investor',
      primaryKpiFocus: 'financialHealth',
      secondaryKpiFocus: 'operationalEfficiency',
    },
    supplier: {
      id: 'neg-supplier',
      category: 'supplier',
      name: 'Farhan Qureshi',
      role: 'Director of Strategic Supply & Logistics',
      organisation: 'IndusChain Fulfilment Partners',
      personality: 'Pragmatic, volume-focused, allergic to abrupt SLA penalties without buffer.',
      objectives: [
        'Secure minimum 18-month hub volume commitment and 30-day payable settlement',
        'Avoid retroactive SLA fines during ERP transition windows',
      ],
      constraints: [
        'Cannot absorb >8% unit freight compression without fuel-index clause',
        'Needs 4-week lead notice for regional hub route changes',
      ],
      preferences: [
        'Shared telemetry API access for predictive replenishment',
        'Co-funded peak-season surge capacity retainers',
      ],
      flexibility: 68,
      openingPosition: `We can absorb weekend hub bottlenecks for ${companyName}, provided payable terms and minimum volume corridors are locked.`,
      linkedSimulationStakeholder: 'operations',
      primaryKpiFocus: 'operationalEfficiency',
      secondaryKpiFocus: 'financialHealth',
    },
    partner: {
      id: 'neg-partner',
      category: 'partner',
      name: 'Nikhil Subramanian',
      role: 'VP Enterprise Alliances',
      organisation: 'FinEdge Commerce & Co-Pilot Systems',
      personality: 'Collaborative, IP-conscious, seeks joint market upside and shared risk.',
      objectives: [
        'Co-deploy workflow automation software with revenue-share upside',
        'Preserve data ownership and liability caps on AI integration errors',
      ],
      constraints: [
        'Will not accept unlimited indemnity for legacy ERP data quality',
        'Requires joint executive steering committee',
      ],
      preferences: [
        'Milestone-gated rollout across flagship zones first',
        'Joint customer privacy certification',
      ],
      flexibility: 72,
      openingPosition: `Our engineering team is ready to accelerate ${companyName}’s rollout if liability caps and milestone licensing are balanced.`,
      linkedSimulationStakeholder: 'operations',
      primaryKpiFocus: 'operationalEfficiency',
      secondaryKpiFocus: 'brandReputation',
    },
    executive: {
      id: 'neg-executive',
      category: 'executive',
      name: 'Ananya Sengupta',
      role: 'Chief People & Transformation Officer',
      organisation: `${companyName} Executive Council`,
      personality: 'Principled, protective of operational morale, focused on retention & governance.',
      objectives: [
        'Ring-fence frontline reskilling fund and transparent severance guardrails',
        'Prevent silent attrition among hub supervisors during transition',
      ],
      constraints: [
        'Refuses unannounced store-level headcount cuts without transition notice',
        'Requires joint HR-Operations sign-off on shift algorithms',
      ],
      preferences: [
        'Co-designed pilot zones with frontline supervisor feedback',
        'Internal mobility guarantee for displaced staff',
      ],
      flexibility: 64,
      openingPosition: `If ${companyName} pushes rapid automation without a funded reskilling compact, internal cohesion will fracture.`,
      linkedSimulationStakeholder: 'employee',
      primaryKpiFocus: 'employeeTrust',
      secondaryKpiFocus: 'operationalEfficiency',
    },
    customer: {
      id: 'neg-customer',
      category: 'customer',
      name: 'Rohan Deshpande',
      role: 'Enterprise & Loyalty Consumer Chair',
      organisation: 'National Consumer Forum',
      personality: 'Skeptical of corporate spin, fiercely focused on opt-out privacy & service reliability.',
      objectives: [
        'Mandate explicit opt-in/opt-out consent for camera & loyalty AI telemetry',
        'Guarantee human-assisted service lanes and zero surprise surcharges',
      ],
      constraints: [
        'Cannot endorse brand campaigns containing dark-pattern consent flows',
        'Will escalate public advisory if SLA response exceeds 24 hours',
      ],
      preferences: [
        'Independent quarterly privacy audit summary',
        'Immediate service recovery credits for disrupted orders',
      ],
      flexibility: 52,
      openingPosition: `Shoppers want reliability and genuine data privacy from ${companyName}, not opaque algorithmic tracking.`,
      linkedSimulationStakeholder: 'customer',
      primaryKpiFocus: 'customerSatisfaction',
      secondaryKpiFocus: 'brandReputation',
    },
    regulator: {
      id: 'neg-regulator',
      category: 'regulator',
      name: 'Justice (Retd.) K. Balasubramanian',
      role: 'Digital Commerce & Data Governance Ombudsman',
      organisation: 'Industry Compliance & Standards Board',
      personality: 'Formal, precedent-driven, zero tolerance for non-disclosure or compliance shortcuts.',
      objectives: [
        'Ensure full compliance with Digital Personal Data Protection & labour transition norms',
        'Establish verifiable audit trail for automated decision systems',
      ],
      constraints: [
        'Statutory reporting deadlines cannot be waived',
        'Material data incidents must be disclosed within 24 hours',
      ],
      preferences: [
        'Proactive self-audit charter before formal notices',
        'Board-level compliance officer accountability',
      ],
      flexibility: 40,
      openingPosition: `Regulatory forbearance depends strictly on ${companyName} submitting verifiable compliance and disclosure safeguards.`,
      linkedSimulationStakeholder: 'customer',
      primaryKpiFocus: 'brandReputation',
      secondaryKpiFocus: 'customerSatisfaction',
    },
  };
}

export function evaluateProposalProgress(params: {
  stakeholder: NegotiationStakeholderProfile;
  proposal: NegotiationProposal;
  currentProgress: number;
  currentFlexibility: number;
}): {
  nextProgress: number;
  nextFlexibility: number;
  suggestedStatusHint: 'closing_ready' | 'counteroffer' | 'strained';
} {
  const { stakeholder, proposal, currentProgress, currentFlexibility } = params;

  let progressDelta = 12;
  let flexDelta = -6;

  if (proposal.concessionLevel === 'generous') {
    progressDelta += 20;
    flexDelta += 6;
  } else if (proposal.concessionLevel === 'moderate') {
    progressDelta += 14;
    flexDelta += 2;
  } else {
    progressDelta += 4;
    flexDelta -= 8;
  }

  if (proposal.financialCommitment === 'balanced') {
    progressDelta += 8;
  } else if (
    proposal.financialCommitment === 'aggressive' &&
    stakeholder.category === 'investor'
  ) {
    progressDelta += 6;
  } else if (
    proposal.financialCommitment === 'conservative' &&
    (stakeholder.category === 'regulator' || stakeholder.category === 'customer')
  ) {
    progressDelta += 6;
  }

  if (proposal.governanceGuarantee.trim().length >= 16) {
    progressDelta += 6;
  }

  // Harder stakeholders require stronger alignment
  const frictionFactor = stakeholder.flexibility < 50 ? 0.85 : 1;
  const nextProgress = clampScore(currentProgress + Math.round(progressDelta * frictionFactor));
  const nextFlexibility = clampScore(currentFlexibility + flexDelta);

  const suggestedStatusHint =
    nextProgress >= 75
      ? 'closing_ready'
      : nextFlexibility < 25
      ? 'strained'
      : 'counteroffer';

  return { nextProgress, nextFlexibility, suggestedStatusHint };
}

export function buildDeterministicNegotiationReply(params: {
  stakeholder: NegotiationStakeholderProfile;
  userMessage: string;
  proposal?: NegotiationProposal;
  progressScore: number;
  flexibilityRemaining: number;
  companyName: string;
  stabilityIndex: number;
}): {
  reply: string;
  stanceSummary: string;
  counterofferSummary: string;
  progressDelta: number;
  flexibilityDelta: number;
} {
  const { stakeholder, userMessage, proposal, progressScore, flexibilityRemaining, companyName, stabilityIndex } =
    params;

  if (proposal) {
    const isFirm = proposal.concessionLevel === 'firm';
    const counterofferSummary =
      progressScore >= 72
        ? `Ready to close if ${companyName} locks the ${proposal.timelineWeeks}-week milestone schedule and ${proposal.governanceGuarantee || 'quarterly review gate'}.`
        : isFirm
        ? `Counterproposal: Shift from "${proposal.concessionLevel}" stance to shared risk-sharing with a ${Math.max(4, proposal.timelineWeeks - 2)}-week verification checkpoint.`
        : `Counterproposal: Accept core "${proposal.headline}" framework if paired with explicit SLA covenant and written audit trigger.`;

    const reply =
      progressScore >= 72
        ? `Your "${proposal.headline}" terms address our core objective (${stakeholder.objectives[0]}). With ${companyName}'s stability at ${stabilityIndex}/100, we are prepared to finalise this agreement on the table.`
        : `We reviewed "${proposal.headline}" (${proposal.financialCommitment} commitment, ${proposal.timelineWeeks}-week horizon). While constructive, we remain constrained by: ${stakeholder.constraints[0]}. ${counterofferSummary}`;

    return {
      reply,
      stanceSummary: progressScore >= 72 ? 'Aligned — Ready for Formal Closure' : 'Negotiating Safeguards',
      counterofferSummary,
      progressDelta: 0,
      flexibilityDelta: 0,
    };
  }

  const lower = userMessage.toLowerCase();
  const addressesObjective =
    lower.includes('milestone') ||
    lower.includes('covenant') ||
    lower.includes('privacy') ||
    lower.includes('reskill') ||
    lower.includes('sla') ||
    lower.includes('audit') ||
    lower.includes('share');

  const progressDelta = addressesObjective ? 10 : 5;
  const flexibilityDelta = addressesObjective ? 2 : -3;

  const counterofferSummary = `${stakeholder.preferences[0]} within a 6–12 week governance horizon.`;
  const reply = addressesObjective
    ? `That speaks directly to our mandate at ${stakeholder.organisation} (${stakeholder.objectives[0]}). To move closer to signature while stability sits at ${stabilityIndex}/100, submit a formal proposal incorporating ${stakeholder.preferences[0]}.`
    : `Understood, though ${stakeholder.organisation} cannot overlook our primary constraint: ${stakeholder.constraints[0]}. With flexibility at ${flexibilityRemaining}/100, show us a concrete proposal addressing ${stakeholder.objectives[0]}.`;

  return {
    reply,
    stanceSummary: addressesObjective ? 'Constructive Engagement' : 'Guarded — Seeking Concessions',
    counterofferSummary,
    progressDelta,
    flexibilityDelta,
  };
}

export function computeDeterministicNegotiationEvaluation(params: {
  negotiation: NegotiationSession;
  finalStatus: Exclude<NegotiationStatus, 'active'>;
}): NegotiationEvaluation {
  const { negotiation, finalStatus } = params;
  const msgCount = negotiation.messages.filter((m) => m.sender === 'ceo').length;
  const propCount = negotiation.proposals.length;
  const progress = negotiation.progressScore;

  const base =
    finalStatus === 'accepted'
      ? Math.max(76, Math.min(94, Math.round(progress * 0.85 + propCount * 5)))
      : finalStatus === 'partial'
      ? Math.max(60, Math.min(80, Math.round(progress * 0.78 + propCount * 4)))
      : Math.max(38, Math.min(58, Math.round(progress * 0.6)));

  const persuasiveClarity = clampScore(base + (msgCount >= 2 ? 4 : -4));
  const strategicLeverage = clampScore(base + (finalStatus === 'accepted' ? 3 : -5));
  const concessionDiscipline = clampScore(
    negotiation.flexibilityRemaining >= 35 ? base + 3 : base - 4
  );
  const empathyAndTrust = clampScore(
    finalStatus === 'rejected' ? base - 8 : base + 2
  );
  const valueCreation = clampScore(base + (propCount >= 1 ? 4 : -6));
  const riskControl = clampScore(
    negotiation.proposals.some((p) => p.governanceGuarantee.trim().length > 10)
      ? base + 5
      : base - 3
  );

  const overallScore = clampScore(
    (persuasiveClarity +
      strategicLeverage +
      concessionDiscipline +
      empathyAndTrust +
      valueCreation +
      riskControl) /
      6
  );

  const primaryKpiLabel =
    KPI_META[negotiation.stakeholder.primaryKpiFocus]?.label ??
    negotiation.stakeholder.primaryKpiFocus;
  const executiveFeedback =
    finalStatus === 'accepted'
      ? `Secured a binding agreement with ${negotiation.stakeholder.name} (${negotiation.stakeholder.organisation}) while protecting ${primaryKpiLabel} priorities.`
      : finalStatus === 'partial'
      ? `Reached a conditional interim compact with ${negotiation.stakeholder.name}; follow-on covenant milestones remain open.`
      : `Talks with ${negotiation.stakeholder.name} collapsed without alignment, heightening friction around ${primaryKpiLabel}.`;

  return {
    overallScore,
    persuasiveClarity,
    strategicLeverage,
    concessionDiscipline,
    empathyAndTrust,
    valueCreation,
    riskControl,
    executiveFeedback,
    recommendations: [
      propCount === 0
        ? 'Submit structured term proposals early to anchor concession boundaries.'
        : 'Continue anchoring proposals with explicit milestone verification gates.',
      finalStatus === 'rejected'
        ? `Re-engage ${negotiation.stakeholder.organisation} via AI Boardroom with concrete governance guarantees.`
        : 'Monitor downstream KPI spillovers in the Butterfly Effect Lab.',
    ],
    source: 'deterministic_fallback',
  };
}

export function computeNegotiationOutcome(params: {
  session: SimulationSession;
  negotiation: NegotiationSession;
  finalStatus: Exclude<NegotiationStatus, 'active'>;
  agreementTerms: string;
  evaluation?: NegotiationEvaluation;
}): NegotiationOutcome {
  const { session, negotiation, finalStatus, agreementTerms, evaluation } = params;
  const st = negotiation.stakeholder;
  const lastProposal = negotiation.proposals[negotiation.proposals.length - 1];

  const kpiDeltas: KPIValues = {
    financialHealth: 0,
    employeeTrust: 0,
    customerSatisfaction: 0,
    brandReputation: 0,
    operationalEfficiency: 0,
  };

  let trustDelta = 0;

  if (finalStatus === 'accepted') {
    kpiDeltas[st.primaryKpiFocus] += 6;
    kpiDeltas[st.secondaryKpiFocus] += 4;
    if (lastProposal?.concessionLevel === 'generous') {
      kpiDeltas.financialHealth -= st.primaryKpiFocus === 'financialHealth' ? 1 : 2;
      trustDelta = 9;
    } else {
      trustDelta = 7;
    }
  } else if (finalStatus === 'partial') {
    kpiDeltas[st.primaryKpiFocus] += 3;
    kpiDeltas[st.secondaryKpiFocus] += 2;
    trustDelta = 3;
  } else {
    kpiDeltas[st.primaryKpiFocus] -= 5;
    kpiDeltas.brandReputation -= 2;
    trustDelta = -8;
  }

  const resolvedEval =
    evaluation ??
    computeDeterministicNegotiationEvaluation({
      negotiation,
      finalStatus,
    });

  const summary =
    finalStatus === 'accepted'
      ? `DealMaster Agreement Signed with ${st.name} (${st.organisation}): ${agreementTerms}`
      : finalStatus === 'partial'
      ? `Conditional Interim Deal with ${st.name} (${st.organisation}): ${agreementTerms}`
      : `DealMaster Impasse with ${st.name} (${st.organisation}): Talks terminated without agreement.`;

  return {
    id: `neg-out-${negotiation.id}`,
    negotiationId: negotiation.id,
    stakeholderCategory: st.category,
    stakeholderName: st.name,
    linkedSimulationStakeholder: st.linkedSimulationStakeholder,
    status: finalStatus,
    agreementTerms,
    kpiDeltas,
    stakeholderTrustDelta: trustDelta,
    summary,
    evaluation: resolvedEval,
    appliedToSimulation: true,
    hourApplied: session.company.hoursElapsed,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Applies a concluded DealMaster negotiation outcome directly into the live CEO 72 simulation.
 * Mutates nothing in place; returns a new SimulationSession with bounded KPIs, trust shifts,
 * Butterfly Effect lineage, and executive news dispatch.
 */
export function applyNegotiationOutcomeToSession(
  session: SimulationSession,
  outcome: NegotiationOutcome
): SimulationSession {
  const existing = session.negotiationOutcomes ?? [];
  if (existing.some((o) => o.negotiationId === outcome.negotiationId)) {
    return session;
  }

  const prevKpis = { ...session.company.kpis.values };
  const nextKpis: KPIValues = { ...prevKpis };
  const appliedDeltas: KPIValues = {
    financialHealth: 0,
    employeeTrust: 0,
    customerSatisfaction: 0,
    brandReputation: 0,
    operationalEfficiency: 0,
  };
  const nextExplanations = { ...session.company.kpis.explanations };

  for (const key of KPI_KEYS) {
    const raw = outcome.kpiDeltas[key] ?? 0;
    const nextVal = clampScore(prevKpis[key] + raw);
    const diff = nextVal - prevKpis[key];
    nextKpis[key] = nextVal;
    appliedDeltas[key] = diff;
    if (diff !== 0) {
      nextExplanations[key] = `DealMaster (${outcome.stakeholderName}) shifted ${
        KPI_META[key].label
      } by ${diff >= 0 ? `+${diff}` : diff} pts (${outcome.status}).`;
    }
  }

  const nextStability = computeStabilityIndex(nextKpis);
  const nextSeverity = computeCrisisSeverity(nextStability, nextKpis);

  const nextStakeholders = { ...session.stakeholders };
  const linkedId: StakeholderId = outcome.linkedSimulationStakeholder;
  const targetStakeholder = nextStakeholders[linkedId];
  const nextTrust = clampScore(targetStakeholder.trustLevel + outcome.stakeholderTrustDelta);
  const actualTrustDelta = nextTrust - targetStakeholder.trustLevel;

  nextStakeholders[linkedId] = {
    ...targetStakeholder,
    previousTrustLevel: targetStakeholder.trustLevel,
    trustLevel: nextTrust,
    stance: deriveStanceFromTrust(nextTrust),
    latestStatement:
      outcome.status === 'rejected'
        ? `Negotiation deadlock reported (${outcome.stakeholderName}); risk posture elevated.`
        : `DealMaster accord reached (${outcome.stakeholderName}): ${outcome.agreementTerms}`,
  };

  const butterflyNode: ButterflyChainNode = {
    id: `bf-neg-${outcome.negotiationId}`,
    sourceType: 'negotiation',
    decisionId: outcome.negotiationId,
    decisionTitle: `DealMaster: ${outcome.stakeholderName} (${outcome.status.toUpperCase()})`,
    optionCode: 'N',
    stage: session.company.stage,
    hour: session.company.hoursElapsed,
    directConsequences: [
      outcome.summary,
      `Negotiation Evaluation Score: ${outcome.evaluation.overallScore}/100`,
    ],
    kpiChanges: KPI_KEYS.map((key) => ({
      key,
      label: KPI_META[key].label,
      delta: appliedDeltas[key],
      newValue: nextKpis[key],
      reason: nextExplanations[key],
    })),
    stakeholderReactions: [
      {
        stakeholderId: linkedId,
        name: targetStakeholder.name,
        role: targetStakeholder.role,
        trustDelta: actualTrustDelta,
        newTrust: nextTrust,
        reaction: nextStakeholders[linkedId].latestStatement,
      },
    ],
    triggeredCrisis: null,
  };

  const newsItem = {
    id: `news-neg-${outcome.negotiationId}`,
    hour: session.company.hoursElapsed,
    stage: session.company.stage,
    headline:
      outcome.status === 'accepted'
        ? `Boardroom Accord Signed: ${outcome.stakeholderName}`
        : outcome.status === 'partial'
        ? `Interim Deal Reached: ${outcome.stakeholderName}`
        : `Negotiation Impasse: ${outcome.stakeholderName}`,
    source: 'DealMaster Negotiation Desk',
    tone:
      outcome.status === 'accepted'
        ? ('positive' as const)
        : outcome.status === 'partial'
        ? ('neutral' as const)
        : ('critical' as const),
    summary: outcome.summary,
  };

  const nextCompany: CompanyState = {
    ...session.company,
    stabilityIndex: nextStability,
    crisisSeverity: nextSeverity,
    kpis: {
      values: nextKpis,
      previous: prevKpis,
      explanations: nextExplanations,
    },
    kpiHistory: [
      ...session.company.kpiHistory,
      {
        hour: session.company.hoursElapsed,
        label: `Hr ${session.company.hoursElapsed}·Deal`,
        ...nextKpis,
        stabilityIndex: nextStability,
      },
    ],
  };

  return {
    ...session,
    updatedAt: new Date().toISOString(),
    negotiationOutcomes: [...existing, outcome],
    company: nextCompany,
    stakeholders: nextStakeholders,
    history: {
      ...session.history,
      butterflyChains: [...session.history.butterflyChains, butterflyNode],
      newsFeed: [newsItem, ...session.history.newsFeed],
    },
    unreadNotifications: session.unreadNotifications + 1,
  };
}

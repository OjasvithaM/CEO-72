import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { INITIAL_STAKEHOLDERS } from '../src/data/stakeholders';
import {
  AssignmentSubmission,
  CustomScenario,
  DecisionOption,
  IndustrySector,
  NegotiationEvaluation,
  NegotiationProposal,
  NegotiationSession,
  NegotiationStatus,
  ScenarioDifficulty,
  Stakeholder,
  StakeholderId,
} from '../src/types/simulation';

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(Number.isFinite(n) ? n : min)));
}

function clampDelta(n: number): number {
  return Math.max(-16, Math.min(16, Math.round(Number.isFinite(n) ? n : 0)));
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  try {
    return await ai.models.generateContent(params);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isTransient =
      msg.includes('503') ||
      msg.includes('UNAVAILABLE') ||
      msg.includes('high demand') ||
      msg.includes('429');
    if (!isTransient) throw err;
    await new Promise((r) => setTimeout(r, 450));
    return ai.models.generateContent(params);
  }
}

export async function runBoardroomAI(params: {
  stakeholderProfile: Record<string, unknown>;
  simulationContext: Record<string, unknown>;
  conversationHistory: Array<{ sender?: string; content?: string }>;
  userMessage: string;
}) {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_UNAVAILABLE');
  }

  const historyLines = params.conversationHistory
    .slice(-6)
    .map(
      (m) =>
        `${m.sender === 'ceo' ? 'CEO' : String(params.stakeholderProfile?.name ?? 'Stakeholder')}: ${String(
          m.content ?? ''
        ).slice(0, 400)}`
    )
    .join('\n');

  const companyName = String(params.simulationContext?.companyName ?? 'the enterprise');

  const prompt = `
You are roleplaying a high-stakes corporate boardroom stakeholder at ${companyName}.
Stay strictly in character. Do NOT fabricate or modify KPI numbers—cite only the exact simulation context provided.

STAKEHOLDER PROFILE:
- Name: ${String(params.stakeholderProfile?.name ?? '')}
- Role: ${String(params.stakeholderProfile?.role ?? '')}
- Organisation: ${String(params.stakeholderProfile?.organisation ?? '')}
- Personality: ${String(params.stakeholderProfile?.personality ?? '')}
- Communication Style: ${String(params.stakeholderProfile?.communicationStyle ?? '')}
- Core Priorities: ${
    Array.isArray(params.stakeholderProfile?.priorities)
      ? params.stakeholderProfile.priorities.join('; ')
      : ''
  }
- Current Trust Level in CEO: ${Number(params.stakeholderProfile?.trustLevel ?? 50)}/100 (${String(
    params.stakeholderProfile?.stance ?? 'cautious'
  )})

CURRENT SIMULATION CONTEXT:
${JSON.stringify(params.simulationContext ?? {}, null, 2)}

RECENT CONVERSATION:
${historyLines || 'None yet.'}

CEO'S MESSAGE TO YOU:
"${params.userMessage.trim()}"

Respond concisely (2-4 crisp executive sentences) reflecting your specific priorities, memory of recorded decisions, and current company KPIs.
`;

  const response = await generateContentWithRetry(ai, {
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are an executive stakeholder inside CEO 72: The Living Boardroom. Return valid JSON matching the schema.',
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          stanceSummary: { type: Type.STRING },
          keyRiskHighlighted: { type: Type.STRING },
        },
        required: ['reply', 'stanceSummary', 'keyRiskHighlighted'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '').trim()) as {
    reply?: unknown;
    stanceSummary?: unknown;
    keyRiskHighlighted?: unknown;
  };
  if (typeof parsed.reply !== 'string' || !parsed.reply.trim()) {
    throw new Error('Malformed structured response from Gemini.');
  }
  return {
    reply: parsed.reply.trim(),
    stanceSummary:
      typeof parsed.stanceSummary === 'string'
        ? parsed.stanceSummary.trim()
        : 'Monitoring execution',
    keyRiskHighlighted:
      typeof parsed.keyRiskHighlighted === 'string'
        ? parsed.keyRiskHighlighted.trim()
        : 'Balanced execution risk',
  };
}

export async function runStrategicAnalysisAI(params: {
  analysisType: 'decision_option' | 'crisis_briefing' | 'leadership_summary';
  targetTitle: string;
  simulationContext: Record<string, unknown>;
}) {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_UNAVAILABLE');
  }

  const prompt = `
Provide a sharp executive advisory brief for the CEO.
Analysis Type: ${params.analysisType}
Focus Subject: ${params.targetTitle}
Simulation Context (authoritative numbers—never alter these numbers):
${JSON.stringify(params.simulationContext ?? {}, null, 2)}
`;

  const response = await generateContentWithRetry(ai, {
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are a strategic corporate advisor in CEO 72. Provide crisp, realistic executive analysis grounded strictly in the provided simulation numbers.',
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING },
          strategicInsight: { type: Type.STRING },
          primaryTradeOff: { type: Type.STRING },
          recommendedWatchpoint: { type: Type.STRING },
        },
        required: ['headline', 'strategicInsight', 'primaryTradeOff', 'recommendedWatchpoint'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '').trim()) as {
    headline?: unknown;
    strategicInsight?: unknown;
    primaryTradeOff?: unknown;
    recommendedWatchpoint?: unknown;
  };
  if (typeof parsed.strategicInsight !== 'string') {
    throw new Error('Malformed analysis output.');
  }
  return {
    headline: String(parsed.headline ?? 'Executive Advisory'),
    strategicInsight: parsed.strategicInsight,
    primaryTradeOff: String(parsed.primaryTradeOff ?? ''),
    recommendedWatchpoint: String(parsed.recommendedWatchpoint ?? ''),
  };
}

export async function runNegotiationTurnAI(params: {
  negotiation: NegotiationSession;
  userMessage: string;
  proposal?: NegotiationProposal;
  simulationContext: Record<string, unknown>;
}) {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_UNAVAILABLE');
  }

  const { negotiation, userMessage, proposal, simulationContext } = params;
  const st = negotiation.stakeholder;
  const recentHistory = negotiation.messages
    .slice(-8)
    .map((m) => `${m.sender.toUpperCase()}: ${m.content}`)
    .join('\n');

  const prompt = `
You are negotiating as ${st.name}, ${st.role} at ${st.organisation} inside DealMaster (CEO 72 Negotiation Arena).

YOUR PROFILE:
- Category: ${st.category}
- Personality: ${st.personality}
- Core Objectives: ${st.objectives.join('; ')}
- Hard Constraints: ${st.constraints.join('; ')}
- Preferences: ${st.preferences.join('; ')}
- Current Flexibility Remaining: ${negotiation.flexibilityRemaining}/100
- Current Negotiation Progress: ${negotiation.progressScore}/100

LIVE SIMULATION CONTEXT (do not alter KPI numbers):
${JSON.stringify(simulationContext ?? {}, null, 2)}

SESSION HISTORY:
${recentHistory || 'Opening turn.'}

CEO'S LATEST INPUT:
${userMessage}
${proposal ? `STRUCTURED PROPOSAL SUBMITTED:\n${JSON.stringify(proposal, null, 2)}` : ''}

Respond realistically in character (2-4 executive sentences). Evaluate whether the CEO respected your constraints and objectives. If needed, issue a crisp, concrete counteroffer. Provide realistic bounded shifts: progressDelta (-10 to +20) and flexibilityDelta (-12 to +8).
`;

  const response = await generateContentWithRetry(ai, {
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are an executive counterparty in DealMaster AI Negotiation Arena. Return valid JSON matching schema.',
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          stanceSummary: { type: Type.STRING },
          counterofferSummary: { type: Type.STRING },
          progressDelta: { type: Type.INTEGER },
          flexibilityDelta: { type: Type.INTEGER },
        },
        required: [
          'reply',
          'stanceSummary',
          'counterofferSummary',
          'progressDelta',
          'flexibilityDelta',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '').trim()) as {
    reply?: unknown;
    stanceSummary?: unknown;
    counterofferSummary?: unknown;
    progressDelta?: unknown;
    flexibilityDelta?: unknown;
  };
  if (typeof parsed.reply !== 'string' || !parsed.reply.trim()) {
    throw new Error('Malformed negotiation turn response.');
  }

  return {
    reply: parsed.reply.trim(),
    stanceSummary: String(parsed.stanceSummary ?? 'Active Negotiation'),
    counterofferSummary: String(parsed.counterofferSummary ?? ''),
    progressDelta: Math.max(-10, Math.min(20, Math.round(Number(parsed.progressDelta ?? 6)))),
    flexibilityDelta: Math.max(-12, Math.min(8, Math.round(Number(parsed.flexibilityDelta ?? -2)))),
  };
}

export async function runNegotiationEvaluationAI(params: {
  negotiation: NegotiationSession;
  finalStatus: Exclude<NegotiationStatus, 'active'>;
  agreementTerms: string;
}): Promise<NegotiationEvaluation> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_UNAVAILABLE');
  }

  const { negotiation, finalStatus, agreementTerms } = params;
  const transcript = negotiation.messages
    .slice(-12)
    .map((m) => `${m.sender.toUpperCase()}: ${m.content}`)
    .join('\n');

  const prompt = `
Evaluate the CEO's negotiation performance in DealMaster.
Counterparty: ${negotiation.stakeholder.name} (${negotiation.stakeholder.role}, ${negotiation.stakeholder.organisation})
Objectives: ${negotiation.stakeholder.objectives.join('; ')}
Constraints: ${negotiation.stakeholder.constraints.join('; ')}
Final Outcome: ${finalStatus}
Final Terms: ${agreementTerms}
Progress Score Reached: ${negotiation.progressScore}/100

TRANSCRIPT:
${transcript}

Score each dimension from 0 to 100 based strictly on observed dialogue and proposals.
`;

  const response = await generateContentWithRetry(ai, {
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are an executive negotiation assessor. Return strict JSON scoring and constructive coaching.',
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallScore: { type: Type.INTEGER },
          persuasiveClarity: { type: Type.INTEGER },
          strategicLeverage: { type: Type.INTEGER },
          concessionDiscipline: { type: Type.INTEGER },
          empathyAndTrust: { type: Type.INTEGER },
          valueCreation: { type: Type.INTEGER },
          riskControl: { type: Type.INTEGER },
          executiveFeedback: { type: Type.STRING },
          recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'overallScore',
          'persuasiveClarity',
          'strategicLeverage',
          'concessionDiscipline',
          'empathyAndTrust',
          'valueCreation',
          'riskControl',
          'executiveFeedback',
          'recommendations',
        ],
      },
    },
  });

  const p = JSON.parse((response.text ?? '').trim()) as Record<string, unknown>;
  return {
    overallScore: clamp(Number(p.overallScore ?? 72)),
    persuasiveClarity: clamp(Number(p.persuasiveClarity ?? 72)),
    strategicLeverage: clamp(Number(p.strategicLeverage ?? 70)),
    concessionDiscipline: clamp(Number(p.concessionDiscipline ?? 70)),
    empathyAndTrust: clamp(Number(p.empathyAndTrust ?? 72)),
    valueCreation: clamp(Number(p.valueCreation ?? 74)),
    riskControl: clamp(Number(p.riskControl ?? 72)),
    executiveFeedback: String(p.executiveFeedback ?? 'Negotiation concluded.'),
    recommendations: Array.isArray(p.recommendations)
      ? p.recommendations.map(String).slice(0, 4)
      : ['Continue anchoring governance guarantees in early proposals.'],
    source: 'gemini',
  };
}

export async function generateCustomScenarioAI(params: {
  prompt: string;
  industry: IndustrySector;
  region: 'India' | 'International';
  difficulty: ScenarioDifficulty;
  ownerId: string;
  ownerName: string;
}): Promise<CustomScenario> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_UNAVAILABLE');
  }

  const aiPrompt = `
Create a deeply realistic 72-hour CEO business crisis simulation scenario for CEO 72: Scenario Studio.
User Prompt / Focus: "${params.prompt.trim()}"
Industry: ${params.industry}
Region Context: ${params.region}
Difficulty: ${params.difficulty}

Generate complete coherent business context, 4 distinct boardroom stakeholders (investor, employee, customer, operations), 5 initial KPI scores (each between 38 and 62), 3 stages of crisis progression, and 9 decision options (3 options A, B, C for Stage 1, Stage 2, and Stage 3) representing genuine executive trade-offs (no universally perfect choice). Keep KPI deltas bounded between -14 and +14.
`;

  const response = await generateContentWithRetry(ai, {
    model: 'gemini-4-hydrogen',
    contents: aiPrompt,
    config: {
      systemInstruction:
        'You are a senior business-school case architect designing interactive crisis simulations for CEO 72. Return strict valid JSON matching the schema.',
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          companyName: { type: Type.STRING },
          headquarters: { type: Type.STRING },
          revenueScale: { type: Type.STRING },
          employeesCount: { type: Type.INTEGER },
          storesOrSitesCount: { type: Type.INTEGER },
          companyBackground: { type: Type.STRING },
          initialSituation: { type: Type.STRING },
          initialKpis: {
            type: Type.OBJECT,
            properties: {
              financialHealth: { type: Type.INTEGER },
              employeeTrust: { type: Type.INTEGER },
              customerSatisfaction: { type: Type.INTEGER },
              brandReputation: { type: Type.INTEGER },
              operationalEfficiency: { type: Type.INTEGER },
            },
            required: [
              'financialHealth',
              'employeeTrust',
              'customerSatisfaction',
              'brandReputation',
              'operationalEfficiency',
            ],
          },
          stakeholders: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                name: { type: Type.STRING },
                role: { type: Type.STRING },
                organisation: { type: Type.STRING },
                personality: { type: Type.STRING },
                mainConcern: { type: Type.STRING },
                latestStatement: { type: Type.STRING },
                priorities: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'id',
                'name',
                'role',
                'organisation',
                'personality',
                'mainConcern',
                'latestStatement',
                'priorities',
              ],
            },
          },
          stages: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stage: { type: Type.INTEGER },
                title: { type: Type.STRING },
                objective: { type: Type.STRING },
                briefing: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      code: { type: Type.STRING },
                      title: { type: Type.STRING },
                      subtitle: { type: Type.STRING },
                      description: { type: Type.STRING },
                      pace: { type: Type.STRING },
                      expectedBenefit: { type: Type.STRING },
                      potentialRisk: { type: Type.STRING },
                      shortTermImplications: { type: Type.STRING },
                      longTermImplications: { type: Type.STRING },
                      financialDelta: { type: Type.INTEGER },
                      employeeDelta: { type: Type.INTEGER },
                      customerDelta: { type: Type.INTEGER },
                      brandDelta: { type: Type.INTEGER },
                      operationsDelta: { type: Type.INTEGER },
                    },
                    required: [
                      'code',
                      'title',
                      'subtitle',
                      'description',
                      'pace',
                      'expectedBenefit',
                      'potentialRisk',
                      'shortTermImplications',
                      'longTermImplications',
                      'financialDelta',
                      'employeeDelta',
                      'customerDelta',
                      'brandDelta',
                      'operationsDelta',
                    ],
                  },
                },
              },
              required: ['stage', 'title', 'objective', 'briefing', 'options'],
            },
          },
          unexpectedDevelopments: { type: Type.ARRAY, items: { type: Type.STRING } },
          learningObjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'title',
          'companyName',
          'headquarters',
          'revenueScale',
          'employeesCount',
          'storesOrSitesCount',
          'companyBackground',
          'initialSituation',
          'initialKpis',
          'stakeholders',
          'stages',
          'unexpectedDevelopments',
          'learningObjectives',
        ],
      },
    },
  });

  const raw = JSON.parse((response.text ?? '').trim()) as Record<string, unknown>;
  const now = new Date().toISOString();
  const id = `scen-${Date.now()}`;

  const rawKpis = (raw.initialKpis ?? {}) as Record<string, unknown>;
  const initialKpis = {
    financialHealth: clamp(Number(rawKpis.financialHealth ?? 48), 32, 68),
    employeeTrust: clamp(Number(rawKpis.employeeTrust ?? 50), 32, 68),
    customerSatisfaction: clamp(Number(rawKpis.customerSatisfaction ?? 52), 32, 68),
    brandReputation: clamp(Number(rawKpis.brandReputation ?? 51), 32, 68),
    operationalEfficiency: clamp(Number(rawKpis.operationalEfficiency ?? 45), 32, 68),
  };

  const stakeholderIds: StakeholderId[] = ['investor', 'employee', 'customer', 'operations'];
  const rawStakeholders = Array.isArray(raw.stakeholders) ? raw.stakeholders : [];
  const stakeholders = {} as Record<StakeholderId, Stakeholder>;

  stakeholderIds.forEach((sid, idx) => {
    const found =
      (rawStakeholders.find((s: Record<string, unknown>) => s.id === sid) as
        | Record<string, unknown>
        | undefined) ??
      (rawStakeholders[idx] as Record<string, unknown> | undefined) ??
      {};
    const base = INITIAL_STAKEHOLDERS[sid];
    stakeholders[sid] = {
      ...base,
      id: sid,
      name: String(found.name ?? base.name),
      role: String(found.role ?? base.role),
      organisation: String(found.organisation ?? String(raw.companyName ?? base.organisation)),
      personality: String(found.personality ?? base.personality),
      mainConcern: String(found.mainConcern ?? base.mainConcern),
      currentPosition: String(found.mainConcern ?? base.currentPosition),
      latestStatement: String(found.latestStatement ?? base.latestStatement),
      priorities: Array.isArray(found.priorities)
        ? found.priorities.map(String).slice(0, 3)
        : [...base.priorities],
      trustLevel: 50,
      previousTrustLevel: 50,
      stance: 'cautious',
    };
  });

  const rawStages = Array.isArray(raw.stages) ? raw.stages : [];
  const stageMetadata = {
    1: {
      title: 'Stage 1 — Crisis Triage & Posture',
      hourWindow: 'Hours 0–24',
      objective: 'Set immediate executive strategy.',
      briefing: String(raw.initialSituation ?? ''),
    },
    2: {
      title: 'Stage 2 — Operational & Stakeholder Rollout',
      hourWindow: 'Hours 24–48',
      objective: 'Manage cascading impacts across stakeholders.',
      briefing: 'Initial directives are producing tangible operational and trust shifts.',
    },
    3: {
      title: 'Stage 3 — Board Resolution & Compact',
      hourWindow: 'Hours 48–72',
      objective: 'Stabilise company posture before the 72-hour board review.',
      briefing: 'The board evaluates 72-hour stability, compliance, and long-term trajectory.',
    },
  };

  const decisionOptions: DecisionOption[] = [];
  ([1, 2, 3] as const).forEach((st) => {
    const foundStage =
      (rawStages.find((s: Record<string, unknown>) => Number(s.stage) === st) as
        | Record<string, unknown>
        | undefined) ??
      (rawStages[st - 1] as Record<string, unknown> | undefined);

    if (foundStage) {
      stageMetadata[st] = {
        title: String(foundStage.title ?? stageMetadata[st].title),
        hourWindow: st === 1 ? 'Hours 0–24' : st === 2 ? 'Hours 24–48' : 'Hours 48–72',
        objective: String(foundStage.objective ?? stageMetadata[st].objective),
        briefing: String(foundStage.briefing ?? stageMetadata[st].briefing),
      };
    }

    const rawOpts = Array.isArray(foundStage?.options) ? foundStage.options : [];
    (['A', 'B', 'C'] as const).forEach((code, optIdx) => {
      const ro = (rawOpts[optIdx] ?? {}) as Record<string, unknown>;
      const fDelta = clampDelta(Number(ro.financialDelta ?? (optIdx === 0 ? 8 : optIdx === 1 ? 4 : -4)));
      const eDelta = clampDelta(Number(ro.employeeDelta ?? (optIdx === 0 ? -9 : optIdx === 1 ? 5 : 8)));
      const cDelta = clampDelta(Number(ro.customerDelta ?? (optIdx === 0 ? -3 : optIdx === 1 ? 6 : 4)));
      const bDelta = clampDelta(Number(ro.brandDelta ?? (optIdx === 0 ? -2 : optIdx === 1 ? 5 : 6)));
      const oDelta = clampDelta(Number(ro.operationsDelta ?? (optIdx === 0 ? 10 : optIdx === 1 ? 7 : 2)));

      const trustDeltas: Record<StakeholderId, number> = {
        investor: clampDelta(Math.round(fDelta * 0.9)),
        employee: clampDelta(Math.round(eDelta * 0.9)),
        customer: clampDelta(Math.round(cDelta * 0.9)),
        operations: clampDelta(Math.round(oDelta * 0.7)),
      };

      const paceRaw = String(ro.pace ?? '');
      const pace: 'rapid' | 'phased' | 'conservative' =
        paceRaw === 'rapid' || paceRaw === 'phased' || paceRaw === 'conservative'
          ? paceRaw
          : optIdx === 0
          ? 'rapid'
          : optIdx === 1
          ? 'phased'
          : 'conservative';

      const optTitle = String(ro.title ?? `Stage ${st} Option ${code}`);

      decisionOptions.push({
        id: `${id}-s${st}-${code.toLowerCase()}`,
        stage: st,
        category:
          st === 1
            ? 'automation_strategy'
            : st === 2
            ? 'governance_and_margin'
            : 'institutional_compact',
        code,
        title: optTitle,
        subtitle: String(ro.subtitle ?? 'Strategic crisis response pathway'),
        description: String(ro.description ?? optTitle),
        expectedBenefits: [String(ro.expectedBenefit ?? 'Strengthens priority operational metrics')],
        potentialRisks: [String(ro.potentialRisk ?? 'Creates cross-stakeholder trade-off pressure')],
        shortTermImplications: String(ro.shortTermImplications ?? 'Immediate shift across priority KPIs.'),
        longTermImplications: String(ro.longTermImplications ?? 'Reshapes 72-hour institutional resilience.'),
        implementationConsiderations: `Coordinate milestone checkpoints with ${stakeholders.operations.name} and ${stakeholders.investor.name}.`,
        estimatedTimeHours: 24,
        kpiDeltas: {
          financialHealth: fDelta,
          employeeTrust: eDelta,
          customerSatisfaction: cDelta,
          brandReputation: bDelta,
          operationalEfficiency: oDelta,
        },
        stakeholderTrustDeltas: trustDeltas,
        stakeholderReactions: stakeholderIds.map((sid) => ({
          stakeholderId: sid,
          reaction: `${stakeholders[sid].name} responded to "${optTitle}" (${
            trustDeltas[sid] >= 0 ? `+${trustDeltas[sid]}` : trustDeltas[sid]
          } trust).`,
          trustDelta: trustDeltas[sid],
          resultingStance:
            trustDeltas[sid] >= 5 ? 'supportive' : trustDeltas[sid] <= -5 ? 'concerned' : 'cautious',
        })),
        butterflyDirectEffects: [
          `Enacted "${optTitle}" during Stage ${st}.`,
          String(ro.shortTermImplications ?? 'Triggered measurable KPI shifts.'),
        ],
        butterflySecondaryEffects: [String(ro.longTermImplications ?? 'Altered Stage 3 equilibrium.')],
        strategicTags: {
          pace,
          ethicalFocus: pace === 'rapid' ? 42 : pace === 'phased' ? 78 : 88,
          financialFocus: pace === 'rapid' ? 88 : pace === 'phased' ? 68 : 44,
          longTermFocus: pace === 'rapid' ? 45 : pace === 'phased' ? 84 : 78,
        },
      });
    });
  });

  const companyName = String(raw.companyName ?? 'Generated Enterprise');

  return {
    id,
    title: String(raw.title ?? `${companyName} — 72-Hour Crisis`),
    industry: params.industry,
    region: params.region,
    difficulty: params.difficulty,
    status: 'draft',
    companyName,
    headquarters: String(raw.headquarters ?? (params.region === 'India' ? 'Mumbai, India' : 'London, UK')),
    revenueScale: String(raw.revenueScale ?? (params.region === 'India' ? '₹2,400 Cr' : '$1.4B Annualised')),
    employeesCount: Math.max(100, Number(raw.employeesCount ?? 4800)),
    storesOrSitesCount: Math.max(1, Number(raw.storesOrSitesCount ?? 64)),
    companyBackground: String(raw.companyBackground ?? ''),
    initialSituation: String(raw.initialSituation ?? ''),
    initialKpis,
    kpiExplanations: {
      financialHealth: 'Baseline margin & liquidity sensitivity at crisis onset.',
      employeeTrust: 'Baseline workforce confidence ahead of CEO turnaround mandate.',
      customerSatisfaction: 'Current customer/client SLA and trust baseline.',
      brandReputation: 'External media and regulatory credibility at Hour 0.',
      operationalEfficiency: 'Core throughput and systems readiness at Hour 0.',
    },
    stageMetadata,
    stakeholders,
    decisionOptions,
    eventRules: [
      {
        templateId: `${id}-ev-workforce`,
        title: `${companyName} Workforce & Execution Friction`,
        category: 'workforce',
        severity: 'critical',
        description: 'Internal teams escalated concerns over transformation pace and workload stability.',
        triggerConditionLabel: 'Employee Trust < 46',
        triggerRule: { type: 'kpi_below', kpiKey: 'employeeTrust', threshold: 46 },
        affectedKpis: { employeeTrust: -4, operationalEfficiency: -4 },
        actionOptions: [
          {
            id: `${id}-ev1-a`,
            label: 'Convene Joint Transition & Reskilling Council',
            hoursCost: 6,
            kpiAdjustments: { employeeTrust: 7, financialHealth: -2, brandReputation: 2 },
            trustAdjustments: { employee: 9, investor: -2 },
            outcomeNote: 'Joint transition guarantees restored operational alignment.',
          },
          {
            id: `${id}-ev1-b`,
            label: 'Authorise Targeted Continuity Retention Bonus',
            hoursCost: 4,
            kpiAdjustments: { employeeTrust: 5, financialHealth: -4, operationalEfficiency: 3 },
            trustAdjustments: { employee: 6, operations: 4 },
            outcomeNote: 'Retention bonus stabilised frontline hub attendance.',
          },
        ],
      },
      {
        templateId: `${id}-ev-finance`,
        title: `${companyName} Institutional Liquidity Covenant Check`,
        category: 'investor',
        severity: 'critical',
        description: 'Lead investors demanded an unscheduled capital-efficiency and margin verification.',
        triggerConditionLabel: 'Financial Health < 46',
        triggerRule: { type: 'kpi_below', kpiKey: 'financialHealth', threshold: 46 },
        affectedKpis: { financialHealth: -3, brandReputation: -2 },
        actionOptions: [
          {
            id: `${id}-ev2-a`,
            label: 'Present Audited Cost & Working-Capital Triage Plan',
            hoursCost: 6,
            kpiAdjustments: { financialHealth: 8, operationalEfficiency: 3, employeeTrust: -2 },
            trustAdjustments: { investor: 9, employee: -2 },
            outcomeNote: 'Audited liquidity roadmap reassured institutional lenders.',
          },
          {
            id: `${id}-ev2-b`,
            label: 'Negotiate 90-Day Milestone Covenant Window',
            hoursCost: 4,
            kpiAdjustments: { financialHealth: 4, brandReputation: 2 },
            trustAdjustments: { investor: 6 },
            outcomeNote: 'Investors granted a milestone-backed bridge covenant.',
          },
        ],
      },
    ],
    unexpectedDevelopments: Array.isArray(raw.unexpectedDevelopments)
      ? raw.unexpectedDevelopments.map(String).slice(0, 4)
      : ['Unscheduled regulatory and investor milestone check at Hour 24+.'],
    learningObjectives: Array.isArray(raw.learningObjectives)
      ? raw.learningObjectives.map(String).slice(0, 4)
      : ['Balance liquidity urgency with stakeholder trust and ethical governance.'],
    initialNewsFeed: [
      {
        id: `${id}-news-0`,
        hour: 0,
        stage: 1,
        headline: `${companyName} Board Grants 72-Hour Crisis Turnaround Mandate`,
        source: `${params.industry} Executive Wire`,
        tone: 'warning',
        summary: String(raw.initialSituation ?? ''),
      },
    ],
    ownerId: params.ownerId,
    ownerName: params.ownerName,
    sharedWithUserIds: [],
    versions: [
      {
        versionNumber: 1,
        summary: 'Generated via Scenario Studio AI',
        updatedAt: now,
        updatedBy: params.ownerName,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
}

export async function regenerateScenarioSectionAI(params: {
  scenario: CustomScenario;
  section: 'background' | 'unexpectedDevelopments' | 'learningObjectives';
}) {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_UNAVAILABLE');
  }

  const prompt = `
Regenerate the "${params.section}" section for this CEO 72 crisis scenario so it stays cohesive with the company and stakeholders:
Company: ${params.scenario.companyName} (${params.scenario.industry}, ${params.scenario.region})
Title: ${params.scenario.title}
Current Situation: ${params.scenario.initialSituation}
`;

  const response = await generateContentWithRetry(ai, {
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are a business crisis simulation designer. Return valid JSON matching the schema.',
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          companyBackground: { type: Type.STRING },
          initialSituation: { type: Type.STRING },
          items: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['companyBackground', 'initialSituation', 'items'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '').trim()) as {
    companyBackground?: unknown;
    initialSituation?: unknown;
    items?: unknown;
  };
  return {
    companyBackground: String(parsed.companyBackground ?? params.scenario.companyBackground),
    initialSituation: String(parsed.initialSituation ?? params.scenario.initialSituation),
    items: Array.isArray(parsed.items) ? parsed.items.map(String).slice(0, 4) : [],
  };
}

export async function generateStudentCoachingAI(submission: AssignmentSubmission) {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_UNAVAILABLE');
  }

  const prompt = `
Provide a concise educator evaluation brief grounded strictly in this student's real CEO 72 simulation record:
Student: ${submission.studentName}
Scenario: ${submission.scenarioTitle}
Status: ${submission.status} (${submission.hoursElapsed}/72 hours)
Stability Index: ${submission.stabilityIndex}/100
Overall Assessment Score: ${submission.overallScore}/100 (${submission.readinessTier})
Negotiations Completed: ${submission.negotiationCount}
Recorded Decisions: ${JSON.stringify(submission.decisionsSummary)}
Assessment Summary: ${submission.assessment?.executiveSummary ?? 'Not yet finalised.'}
`;

  const response = await generateContentWithRetry(ai, {
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are an executive education advisor assisting a faculty member in CEO 72. Ground every point in the exact student submission metrics provided.',
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING },
          strengthsSummary: { type: Type.STRING },
          coachingFocus: { type: Type.STRING },
          recommendedGradeBand: { type: Type.STRING },
        },
        required: ['headline', 'strengthsSummary', 'coachingFocus', 'recommendedGradeBand'],
      },
    },
  });

  return JSON.parse((response.text ?? '').trim()) as {
    headline: string;
    strengthsSummary: string;
    coachingFocus: string;
    recommendedGradeBand: string;
  };
}

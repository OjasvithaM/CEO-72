import { DECISION_OPTIONS } from './decisionOptions';
import { INITIAL_NEWS_FEED, STAGE_METADATA } from './scenario';
import { INITIAL_STAKEHOLDERS } from './stakeholders';
import { CustomScenario, DecisionOption, ScenarioEventRule, Stakeholder, StakeholderId } from '../types/simulation';

function makeQuickScenarioOptions(params: {
  prefix: string;
  stageBriefs: {
    s1: [string, string, string];
    s2: [string, string, string];
    s3: [string, string, string];
  };
  domainContext: string;
  stakeholderNames: Record<StakeholderId, string>;
}): DecisionOption[] {
  const stages: (1 | 2 | 3)[] = [1, 2, 3];
  const codes: ('A' | 'B' | 'C')[] = ['A', 'B', 'C'];
  const list: DecisionOption[] = [];

  for (const st of stages) {
    const titles =
      st === 1 ? params.stageBriefs.s1 : st === 2 ? params.stageBriefs.s2 : params.stageBriefs.s3;
    const category =
      st === 1
        ? 'automation_strategy'
        : st === 2
        ? 'governance_and_margin'
        : 'institutional_compact';

    codes.forEach((code, idx) => {
      const title = titles[idx];
      const isAggressive = idx === 0;
      const isBalanced = idx === 1;

      const kpiDeltas = isAggressive
        ? {
            financialHealth: st === 1 ? 10 : 8,
            employeeTrust: -11,
            customerSatisfaction: -4,
            brandReputation: -3,
            operationalEfficiency: 12,
          }
        : isBalanced
        ? {
            financialHealth: 4,
            employeeTrust: 5,
            customerSatisfaction: 6,
            brandReputation: 5,
            operationalEfficiency: 7,
          }
        : {
            financialHealth: -5,
            employeeTrust: 9,
            customerSatisfaction: 4,
            brandReputation: 7,
            operationalEfficiency: 2,
          };

      const trustDeltas: Record<StakeholderId, number> = isAggressive
        ? { investor: 10, employee: -12, customer: -5, operations: 5 }
        : isBalanced
        ? { investor: 4, employee: 5, customer: 6, operations: 6 }
        : { investor: -7, employee: 10, customer: 5, operations: 2 };

      list.push({
        id: `${params.prefix}-s${st}-${code.toLowerCase()}`,
        stage: st,
        category,
        code,
        title,
        subtitle: isAggressive
          ? 'Speed & margin-first executive mandate'
          : isBalanced
          ? 'Phased governance & milestone-gated rollout'
          : 'Stakeholder protection & compliance-first track',
        description: `${title} across ${params.domainContext}. Balances operational continuity against liquidity pressure and stakeholder alignment.`,
        expectedBenefits: isAggressive
          ? ['Accelerates immediate cost & throughput gains', 'Signals decisive execution to institutional investors']
          : isBalanced
          ? ['Preserves cross-stakeholder coalition stability', 'Links capital deployment to verified milestones']
          : ['Safeguards workforce morale and regulatory goodwill', 'Reduces near-term compliance or backlash exposure'],
        potentialRisks: isAggressive
          ? ['Triggers sharp employee morale or service friction', 'Increases downstream crisis threshold breaches']
          : isBalanced
          ? ['Requires disciplined milestone governance across teams', 'Modest upfront margin lag vs rapid restructuring']
          : ['Strains investor patience on near-term EBITDA targets', 'Slower operational turnaround velocity'],
        shortTermImplications: isAggressive
          ? 'Immediate throughput lift alongside acute frontline friction.'
          : isBalanced
          ? 'Measured operational improvement with bounded liquidity spend.'
          : 'Strong trust stabilisation with softer immediate financial velocity.',
        longTermImplications: isAggressive
          ? 'High execution volatility unless repaired in later stages.'
          : isBalanced
          ? 'Durable institutional resilience across KPIs.'
          : 'High stakeholder loyalty if margin trajectory is later recovered.',
        implementationConsiderations: `Coordinate directly with ${params.stakeholderNames.operations} and ${params.stakeholderNames.investor} on 24-hour KPI checkpoints.`,
        estimatedTimeHours: 24,
        kpiDeltas,
        stakeholderTrustDeltas: trustDeltas,
        stakeholderReactions: (['investor', 'employee', 'customer', 'operations'] as StakeholderId[]).map(
          (sid) => ({
            stakeholderId: sid,
            reaction:
              trustDeltas[sid] >= 4
                ? `${params.stakeholderNames[sid]} backs "${title}" with clear milestone tracking.`
                : trustDeltas[sid] <= -4
                ? `${params.stakeholderNames[sid]} warns that "${title}" introduces acute risk exposure.`
                : `${params.stakeholderNames[sid]} remains cautious pending Stage ${st} execution metrics.`,
            trustDelta: trustDeltas[sid],
            resultingStance:
              trustDeltas[sid] >= 6
                ? 'supportive'
                : trustDeltas[sid] <= -6
                ? 'concerned'
                : 'cautious',
          })
        ),
        butterflyDirectEffects: [
          `Enacted "${title}" in Stage ${st}.`,
          isAggressive
            ? 'Operational metrics surged while workforce/customer buffers thinned.'
            : isBalanced
            ? 'Cross-functional governance aligned incentives across hubs and investors.'
            : 'Trust buffers expanded while investor margin scrutiny heightened.',
        ],
        butterflySecondaryEffects: [
          'Reshaped downstream event thresholds and Stage 3 board leverage.',
        ],
        strategicTags: {
          pace: isAggressive ? 'rapid' : isBalanced ? 'phased' : 'conservative',
          ethicalFocus: isAggressive ? 40 : isBalanced ? 78 : 88,
          financialFocus: isAggressive ? 90 : isBalanced ? 68 : 42,
          longTermFocus: isAggressive ? 45 : isBalanced ? 82 : 76,
        },
      });
    });
  }
  return list;
}

function makeDefaultEventRules(prefix: string, industryLabel: string): ScenarioEventRule[] {
  return [
    {
      templateId: `${prefix}-workforce-alert`,
      title: `${industryLabel} Workforce Escalation & Shift Friction`,
      category: 'workforce',
      severity: 'critical',
      description: 'Operational staff representatives issued an urgent dispute over unscheduled role transitions.',
      triggerConditionLabel: 'Employee Trust < 46',
      triggerRule: { type: 'kpi_below', kpiKey: 'employeeTrust', threshold: 46 },
      affectedKpis: { employeeTrust: -4, operationalEfficiency: -4 },
      actionOptions: [
        {
          id: `${prefix}-ev1-a`,
          label: 'Convene Joint Safety & Reskilling Council',
          hoursCost: 6,
          kpiAdjustments: { employeeTrust: 7, financialHealth: -2, brandReputation: 2 },
          trustAdjustments: { employee: 9, investor: -2 },
          outcomeNote: 'Joint council commitments restored shift predictability.',
        },
        {
          id: `${prefix}-ev1-b`,
          label: 'Deploy Interim Continuity Stipend',
          hoursCost: 4,
          kpiAdjustments: { employeeTrust: 5, financialHealth: -4, operationalEfficiency: 3 },
          trustAdjustments: { employee: 6, operations: 4, investor: -3 },
          outcomeNote: 'Targeted stipend stabilised core operational teams.',
        },
      ],
    },
    {
      templateId: `${prefix}-financial-alert`,
      title: 'Lead Lender & Institutional Liquidity Review',
      category: 'investor',
      severity: 'critical',
      description: 'Institutional capital partners requested immediate margin and covenant verification.',
      triggerConditionLabel: 'Financial Health < 46',
      triggerRule: { type: 'kpi_below', kpiKey: 'financialHealth', threshold: 46 },
      affectedKpis: { financialHealth: -3, brandReputation: -2 },
      actionOptions: [
        {
          id: `${prefix}-ev2-a`,
          label: 'Enforce Working-Capital & Opex Freeze',
          hoursCost: 6,
          kpiAdjustments: { financialHealth: 8, operationalEfficiency: 3, employeeTrust: -2 },
          trustAdjustments: { investor: 9, employee: -2 },
          outcomeNote: 'Audited capex triage reassured institutional lenders.',
        },
        {
          id: `${prefix}-ev2-b`,
          label: 'Negotiate 90-Day Milestone Covenant',
          hoursCost: 4,
          kpiAdjustments: { financialHealth: 4, brandReputation: 2 },
          trustAdjustments: { investor: 6 },
          outcomeNote: 'Lenders granted a milestone-backed bridge window.',
        },
      ],
    },
    {
      templateId: `${prefix}-customer-alert`,
      title: 'Client Service & Compliance Escalation',
      category: 'customer',
      severity: 'elevated',
      description: 'Key enterprise/consumer accounts flagged SLA lapses and transparency gaps.',
      triggerConditionLabel: 'Customer Satisfaction < 50',
      triggerRule: { type: 'kpi_below', kpiKey: 'customerSatisfaction', threshold: 50 },
      affectedKpis: { customerSatisfaction: -4, brandReputation: -4 },
      actionOptions: [
        {
          id: `${prefix}-ev3-a`,
          label: 'Issue Verified SLA & Data Transparency Charter',
          hoursCost: 6,
          kpiAdjustments: { customerSatisfaction: 8, brandReputation: 5, operationalEfficiency: -1 },
          trustAdjustments: { customer: 10 },
          outcomeNote: 'Verified transparency charter halted account churn.',
        },
        {
          id: `${prefix}-ev3-b`,
          label: 'Provide Priority Service Recovery Credits',
          hoursCost: 4,
          kpiAdjustments: { customerSatisfaction: 5, financialHealth: -3, brandReputation: 3 },
          trustAdjustments: { customer: 6, investor: -2 },
          outcomeNote: 'Service credits cushioned account retention across top tiers.',
        },
      ],
    },
  ];
}

export function getBuiltInBharatNextScenario(): CustomScenario {
  return {
    id: 'bharatnext-retail',
    title: 'BharatNext Retail — AI Automation & Margin Turnaround',
    industry: 'Retail & Consumer',
    region: 'India',
    difficulty: 'standard',
    status: 'published',
    isSystemBuiltIn: true,
    companyName: 'BharatNext Retail',
    headquarters: 'Bengaluru, India',
    revenueScale: '₹4,200 Cr Annualised',
    employeesCount: 18400,
    storesOrSitesCount: 320,
    companyBackground:
      'Leading Indian omnichannel retail chain operating 320 stores and 14 regional hubs facing margin compression from quick-commerce competitors.',
    initialSituation:
      'Quarterly margins fell 340 bps. Investors demand rapid AI automation savings, while 18,400 associates fear displacement and shoppers raise data-privacy objections.',
    initialKpis: {
      financialHealth: 48,
      employeeTrust: 52,
      customerSatisfaction: 56,
      brandReputation: 54,
      operationalEfficiency: 44,
    },
    kpiExplanations: {
      financialHealth: 'Margin compression (-340 bps YoY) from rising fulfilment costs.',
      employeeTrust: 'Store & hub staff anxious over unannounced AI automation rumours.',
      customerSatisfaction: 'Metro delivery lag eroding repeat loyalty checkout scores.',
      brandReputation: 'Mixed media coverage ahead of the 72-hour board turnaround.',
      operationalEfficiency: 'Fragmented legacy ERP causing 68% hub picking utilisation.',
    },
    stageMetadata: STAGE_METADATA,
    stakeholders: INITIAL_STAKEHOLDERS,
    decisionOptions: DECISION_OPTIONS,
    eventRules: makeDefaultEventRules('bharatnext', 'Retail'),
    unexpectedDevelopments: [
      'Workforce slowdown across Bengaluru & Pune hubs if Employee Trust drops below 46.',
      'Quick-commerce rival launches 12-minute metro delivery blitz at Hour 24+.',
    ],
    learningObjectives: [
      'Balance near-term EBITDA recovery with workforce transition ethics.',
      'Trace downstream Butterfly Effect crises across KPIs and stakeholder trust.',
    ],
    initialNewsFeed: INITIAL_NEWS_FEED,
    ownerId: 'system',
    ownerName: 'CEO 72 Curriculum',
    sharedWithUserIds: [],
    versions: [
      {
        versionNumber: 1,
        summary: 'Canonical BharatNext Retail 72-hour crisis baseline',
        updatedAt: '2026-01-01T00:00:00.000Z',
        updatedBy: 'CEO 72 Curriculum',
      },
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

export function getPresetLibraryScenarios(): CustomScenario[] {
  const medStakeholders: Record<StakeholderId, Stakeholder> = {
    investor: {
      ...INITIAL_STAKEHOLDERS.investor,
      name: 'Meera Deshmukh',
      role: 'Healthcare PE Partner',
      organisation: 'Sahyadri Life Capital',
      currentPosition: 'Demanding diagnostic hub margin turnaround without halting lab capex.',
      mainConcern: 'Rising reagent waste and hospital contract delays compressing EBITDA.',
      latestStatement: 'Board patience requires verified lab unit-economics recovery within 72 hours.',
    },
    employee: {
      ...INITIAL_STAKEHOLDERS.employee,
      name: 'Dr. Kavita Iyer',
      role: 'Chief Pathologist & Lab Union Lead',
      organisation: 'MedCore Diagnostics Staff Council',
      currentPosition: 'Seeking strict clinical sign-off safeguards around AI triage software.',
      mainConcern: 'Pathologists fear automated screening overrides without human verification.',
      latestStatement: 'Clinical safety cannot be sacrificed for batch throughput quotas.',
    },
    customer: {
      ...INITIAL_STAKEHOLDERS.customer,
      name: 'Siddharth Menon',
      role: 'Patient Advocacy & Hospital Network Rep',
      organisation: 'National Patient Trust Alliance',
      currentPosition: 'Monitoring turnaround accuracy and patient genomic privacy.',
      mainConcern: 'Delayed diagnostic reports across Tier-2 partner clinics.',
      latestStatement: 'Patients expect transparent data consent and zero diagnostic errors.',
    },
    operations: {
      ...INITIAL_STAKEHOLDERS.operations,
      name: 'Vikramaditya Rao',
      role: 'VP Cold-Chain & Lab Operations',
      organisation: 'MedCore Diagnostics India',
      currentPosition: 'Pushing cold-chain sensor upgrades before regulatory inspection.',
      mainConcern: 'Sample spoilage spikes across 42 regional collection hubs.',
      latestStatement: 'Cold-chain telemetry must stabilise before we expand automated routing.',
    },
  };

  const medCore: CustomScenario = {
    id: 'medcore-diagnostics-india',
    title: 'MedCore Diagnostics India — Clinical AI & Cold-Chain Crisis',
    industry: 'Healthcare',
    region: 'India',
    difficulty: 'elevated',
    status: 'published',
    isSystemBuiltIn: true,
    companyName: 'MedCore Diagnostics India',
    headquarters: 'Hyderabad, India',
    revenueScale: '₹1,850 Cr Annualised',
    employeesCount: 6200,
    storesOrSitesCount: 145,
    companyBackground:
      'Pan-India pathology and diagnostic network operating 145 NABL-accredited labs serving 2,800 partner hospitals.',
    initialSituation:
      'A surprise CDSCO & NABL quality audit flagged cold-chain sample variance and AI pathology triage errors, threatening two major hospital chain contracts.',
    initialKpis: {
      financialHealth: 50,
      employeeTrust: 49,
      customerSatisfaction: 53,
      brandReputation: 51,
      operationalEfficiency: 45,
    },
    kpiExplanations: {
      financialHealth: 'Hospital contract penalties and cold-chain wastage eroding quarterly margin.',
      employeeTrust: 'Senior pathologists contesting mandatory AI-first report triage.',
      customerSatisfaction: 'Tier-2 hospital SLA delays creating referral attrition.',
      brandReputation: 'Trade press scrutinising diagnostic telemetry compliance.',
      operationalEfficiency: '42 regional hubs operating with fragmented sample tracking.',
    },
    stageMetadata: {
      1: {
        title: 'Stage 1 — Audit Triage & Clinical Posture',
        hourWindow: 'Hours 0–24',
        objective: 'Establish clinical AI governance and cold-chain containment posture.',
        briefing: 'Regulators and partner hospital boards expect an immediate 24-hour remediation doctrine.',
      },
      2: {
        title: 'Stage 2 — Hub Rollout & Hospital Retention',
        hourWindow: 'Hours 24–48',
        objective: 'Deploy telemetry fixes while retaining clinician trust and hospital SLAs.',
        briefing: 'Lab capacity and reagent logistics are under acute strain as remediation deploys.',
      },
      3: {
        title: 'Stage 3 — Accreditation & Board Compact',
        hourWindow: 'Hours 48–72',
        objective: 'Lock in long-term clinical governance and sustainable margin recovery.',
        briefing: 'Institutional investors and NABL auditors review final 72-hour compliance stability.',
      },
    },
    stakeholders: medStakeholders,
    decisionOptions: makeQuickScenarioOptions({
      prefix: 'medcore',
      domainContext: 'MedCore’s 145 clinical laboratories and cold-chain hubs',
      stakeholderNames: {
        investor: 'Meera Deshmukh',
        employee: 'Dr. Kavita Iyer',
        customer: 'Siddharth Menon',
        operations: 'Vikramaditya Rao',
      },
      stageBriefs: {
        s1: [
          'Enforce Mandatory AI Triage & Hub Consolidation',
          'Deploy Human-in-the-Loop Clinical AI + Cold-Chain Telemetry',
          'Pause AI Triage & Expand Manual Pathologist Verification',
        ],
        s2: [
          'Renegotiate Reagent Suppliers & Cut Overtime Shifts',
          'Launch Hospital SLA Portal & Accredited Quality Audit',
          'Fund 100% Double-Review Clinics & Emergency Courier Fleet',
        ],
        s3: [
          'Lock Aggressive Margin Recovery & Hub Outsourcing Compact',
          'Establish Joint Clinical Ethics & Investor KPI Charter',
          'Commit Long-Term R&D Accreditation Reserve',
        ],
      },
    }),
    eventRules: makeDefaultEventRules('medcore', 'Clinical'),
    unexpectedDevelopments: [
      'Unscheduled NABL temperature-log inspection at West India hub.',
      'Competing diagnostic network bids on top Metro hospital accounts.',
    ],
    learningObjectives: [
      'Manage patient-safety ethics alongside private-equity margin expectations.',
      'Sequence operational telemetry repairs before scaling automated workflows.',
    ],
    initialNewsFeed: [
      {
        id: 'med-news-1',
        hour: 0,
        stage: 1,
        headline: 'MedCore Board Appoints Crisis CEO Ahead of NABL Quality Review',
        source: 'Hyderabad Pharma & Health Wire',
        tone: 'warning',
        summary: 'Hospital partners await a 72-hour cold-chain and diagnostic AI accountability plan.',
      },
    ],
    ownerId: 'system',
    ownerName: 'CEO 72 Curriculum',
    sharedWithUserIds: [],
    versions: [
      {
        versionNumber: 1,
        summary: 'Published Healthcare crisis simulation',
        updatedAt: '2026-01-01T00:00:00.000Z',
        updatedBy: 'CEO 72 Curriculum',
      },
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  const voltStakeholders: Record<StakeholderId, Stakeholder> = {
    investor: {
      ...INITIAL_STAKEHOLDERS.investor,
      name: 'Elena Lindqvist',
      role: 'Infrastructure Fund Partner',
      organisation: 'Nordic Grid Capital',
      currentPosition: 'Protecting grid EBITDA covenants during emergency cyber hardening.',
      mainConcern: 'Unhedged wholesale power spikes and regulatory fine exposure.',
      latestStatement: 'Capital markets need predictable tariff recovery alongside cyber resilience.',
    },
    employee: {
      ...INITIAL_STAKEHOLDERS.employee,
      name: 'Marcus Vance',
      role: 'Grid Field Engineers Union Chair',
      organisation: 'VoltGrid Operations Guild',
      currentPosition: 'Warning against automated substation switching without field override.',
      mainConcern: '24/7 emergency rotation burnout across 38 transmission zones.',
      latestStatement: 'Field crews cannot absorb continuous emergency callouts without backup staffing.',
    },
    customer: {
      ...INITIAL_STAKEHOLDERS.customer,
      name: 'Priya Subramanian',
      role: 'Industrial Power Consumers Chair',
      organisation: 'Manufacturing Grid Coalition',
      currentPosition: 'Demanding voltage stability guarantees and transparent tariff pass-through.',
      mainConcern: 'Unannounced load-shedding windows halting factory lines.',
      latestStatement: 'Industrial buyers require 24-hour advance outage notices and fair tariffs.',
    },
    operations: {
      ...INITIAL_STAKEHOLDERS.operations,
      name: 'Henrik Sato',
      role: 'Chief Grid Resilience Officer',
      organisation: 'VoltGrid Energy Systems',
      currentPosition: 'Isolating legacy SCADA substations and deploying zero-trust firmware.',
      mainConcern: 'Cascading telemetry blindness across peak-hour substations.',
      latestStatement: 'Sequenced firmware isolation is essential before reconnecting smart meters.',
    },
  };

  const voltGrid: CustomScenario = {
    id: 'voltgrid-energy-cyber',
    title: 'VoltGrid Energy — Smart Grid Cyber & Tariff Shock',
    industry: 'Energy',
    region: 'International',
    difficulty: 'executive',
    status: 'published',
    isSystemBuiltIn: true,
    companyName: 'VoltGrid Energy Systems',
    headquarters: 'Frankfurt & Singapore',
    revenueScale: '$2.9B Annualised',
    employeesCount: 9400,
    storesOrSitesCount: 86,
    companyBackground:
      'Cross-border smart-grid utility managing 86 high-voltage substations and 4.1M industrial/commercial meters.',
    initialSituation:
      'A coordinated SCADA firmware intrusion coinciding with wholesale peak-power spikes forces emergency load balancing and regulatory scrutiny.',
    initialKpis: {
      financialHealth: 47,
      employeeTrust: 51,
      customerSatisfaction: 50,
      brandReputation: 49,
      operationalEfficiency: 43,
    },
    kpiExplanations: {
      financialHealth: 'Spot-market peak procurement and cyber incident reserve pressures.',
      employeeTrust: 'Substation crews strained by round-the-clock manual failovers.',
      customerSatisfaction: 'Industrial manufacturers contesting voltage dips and tariff notices.',
      brandReputation: 'Energy regulators monitoring disclosure speed and grid reliability.',
      operationalEfficiency: 'Legacy SCADA nodes quarantined pending firmware verification.',
    },
    stageMetadata: {
      1: {
        title: 'Stage 1 — Grid Isolation & Containment',
        hourWindow: 'Hours 0–24',
        objective: 'Contain substation cyber exposure while protecting industrial uptime.',
        briefing: 'Determine whether to run aggressive automated failover or staged manual containment.',
      },
      2: {
        title: 'Stage 2 — Tariff Governance & Firmware Rollout',
        hourWindow: 'Hours 24–48',
        objective: 'Balance wholesale cost pass-through against industrial customer retention.',
        briefing: 'Regulators and factory coalitions demand certainty over peak pricing and uptime.',
      },
      3: {
        title: 'Stage 3 — Grid Resilience Compact',
        hourWindow: 'Hours 48–72',
        objective: 'Finalise infrastructure capital plan and regulatory compliance compact.',
        briefing: 'Institutional owners and energy oversight boards review 72-hour resilience scores.',
      },
    },
    stakeholders: voltStakeholders,
    decisionOptions: makeQuickScenarioOptions({
      prefix: 'voltgrid',
      domainContext: 'VoltGrid’s 86 transmission substations and industrial grid',
      stakeholderNames: {
        investor: 'Elena Lindqvist',
        employee: 'Marcus Vance',
        customer: 'Priya Subramanian',
        operations: 'Henrik Sato',
      },
      stageBriefs: {
        s1: [
          'Enforce Immediate Automated Load-Shedding & Tariff Surcharge',
          'Execute Zero-Trust Substation Staging + Field Crew Pairing',
          'Maintain Full Manual Industrial Feed & Absorb Wholesale Spike',
        ],
        s2: [
          'Restructure Field Maintenance Contracts & Cap Capex',
          'Publish Real-Time Grid Telemetry Portal & Shared Tariff Cap',
          'Fund 100% Substation Hardware Redundancy Acceleration',
        ],
        s3: [
          'Prioritise EBITDA Margin Covenant Recovery',
          'Sign Tripartite Grid Resilience & Regulator Audit Compact',
          'Create Long-Horizon Clean Storage & Workforce Reserve',
        ],
      },
    }),
    eventRules: makeDefaultEventRules('voltgrid', 'Grid'),
    unexpectedDevelopments: [
      'Peak-hour substation transformer load alert if Operational Efficiency < 46.',
      'Energy regulator requests public cyber-disclosure briefing.',
    ],
    learningObjectives: [
      'Lead high-stakes cyber-physical infrastructure triage under time pressure.',
      'Negotiate regulated utility tariffs between investors and industrial buyers.',
    ],
    initialNewsFeed: [
      {
        id: 'volt-news-1',
        hour: 0,
        stage: 1,
        headline: 'VoltGrid Activates 72-Hour Cyber & Peak-Load Command Protocol',
        source: 'Global Energy Infrastructure Desk',
        tone: 'critical',
        summary: 'Industrial consumers and regulators monitor substation stability and tariff policy.',
      },
    ],
    ownerId: 'system',
    ownerName: 'CEO 72 Curriculum',
    sharedWithUserIds: [],
    versions: [
      {
        versionNumber: 1,
        summary: 'Published Energy infrastructure crisis simulation',
        updatedAt: '2026-01-01T00:00:00.000Z',
        updatedBy: 'CEO 72 Curriculum',
      },
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  return [getBuiltInBharatNextScenario(), medCore, voltGrid];
}

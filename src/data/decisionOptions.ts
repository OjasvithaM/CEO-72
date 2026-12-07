import { DecisionOption } from '../types/simulation';

export const DECISION_OPTIONS: DecisionOption[] = [
  // =========================================================================
  // STAGE 1: HOURS 0-24 — CORE AI AUTOMATION POSTURE
  // =========================================================================
  {
    id: 'stage1-aggressive',
    stage: 1,
    category: 'automation_strategy',
    code: 'A',
    title: 'Aggressive Automation',
    subtitle: 'Rapid AI deployment across 320 stores & 14 regional fulfilment hubs',
    description:
      'Mandate immediate deployment of automated inventory picking, AI cashierless checkout pilots, and dynamic algorithmic shift scheduling within 30 days to capture fast operating leverage.',
    expectedBenefits: [
      'Immediate jump in fulfilment throughput and labour productivity',
      'Strong signal of margin discipline to institutional investors',
      'Rapid reduction in inventory shrinkage and stockout latency',
    ],
    potentialRisks: [
      'Severe workforce anxiety and potential store/hub slowdowns',
      'Higher implementation failure risk on unpatched legacy ERP nodes',
      'Customer frustration if human assistance desks are cut prematurely',
    ],
    shortTermImplications:
      'Sharp surge in operational efficiency and investor confidence, offset by an immediate drop in employee trust and elevated public scrutiny.',
    longTermImplications:
      'Establishes a lean, high-velocity cost structure if workforce backlash and integration glitches are contained in Stage 2.',
    implementationConsiderations:
      'Requires emergency IT taskforce overtime, high upfront vendor capital outlay, and rapid change-management escalation.',
    estimatedTimeHours: 24,
    kpiDeltas: {
      financialHealth: 9,
      employeeTrust: -18,
      customerSatisfaction: -6,
      brandReputation: -5,
      operationalEfficiency: 18,
    },
    stakeholderTrustDeltas: {
      investor: 16,
      employee: -22,
      customer: -8,
      operations: -4,
    },
    stakeholderReactions: [
      {
        stakeholderId: 'investor',
        reaction: 'Decisive capital discipline. Markets will reward the cost-structure inflection if execution holds.',
        trustDelta: 16,
        resultingStance: 'supportive',
      },
      {
        stakeholderId: 'employee',
        reaction: 'Unilateral automation without reskilling guarantees has triggered emergency union consultations across hubs.',
        trustDelta: -22,
        resultingStance: 'critical',
      },
      {
        stakeholderId: 'customer',
        reaction: 'Shoppers are reporting confusion at self-checkout lanes and asking how camera telemetry is stored.',
        trustDelta: -8,
        resultingStance: 'concerned',
      },
      {
        stakeholderId: 'operations',
        reaction: 'The efficiency targets are aggressive. Our ERP connectors are strained under simultaneous hub cutovers.',
        trustDelta: -4,
        resultingStance: 'concerned',
      },
    ],
    butterflyDirectEffects: [
      'Automated picking bots & AI scheduling deployed across top 180 metro stores',
      '₹145 Cr upfront vendor integration invoice booked against Q1 liquidity',
      '3,200 frontline retail roles flagged for immediate redundancy review',
    ],
    butterflySecondaryEffects: [
      'Employee Trust drops below critical 45-point threshold, activating union escalation risk',
      'Service desk reductions create queues for non-digital shoppers',
    ],
    strategicTags: {
      pace: 'rapid',
      ethicalFocus: 32,
      financialFocus: 90,
      longTermFocus: 55,
    },
  },
  {
    id: 'stage1-gradual',
    stage: 1,
    category: 'automation_strategy',
    code: 'B',
    title: 'Gradual AI Transformation',
    subtitle: 'Phased AI rollout paired with a funded employee reskilling academy',
    description:
      'Launch AI forecasting and assisted checkout in 60 flagship stores first, establish a ₹65 Cr BharatNext Skill Bridge Academy, and publish clear customer privacy opt-in standards.',
    expectedBenefits: [
      'Balanced efficiency gains with minimal legacy ERP disruption',
      'Strong workforce buy-in through protected transition pathways',
      'Higher customer confidence via human-assisted AI services',
    ],
    potentialRisks: [
      'Slower initial margin recovery frustrates impatient shareholders',
      'Competitors may briefly outpace BharatNext on metro delivery speed',
      'Dual-running legacy and AI systems temporarily increases complexity',
    ],
    shortTermImplications:
      'Steady, controlled improvements across trust, brand, and operations with modest near-term financial drag from training investments.',
    longTermImplications:
      'Builds resilient institutional capability and sustainable margins without catastrophic labour or customer churn.',
    implementationConsiderations:
      'Requires disciplined milestone governance so phased rollouts do not stall into bureaucracy.',
    estimatedTimeHours: 24,
    kpiDeltas: {
      financialHealth: -3,
      employeeTrust: 9,
      customerSatisfaction: 6,
      brandReputation: 7,
      operationalEfficiency: 9,
    },
    stakeholderTrustDeltas: {
      investor: -6,
      employee: 14,
      customer: 10,
      operations: 11,
    },
    stakeholderReactions: [
      {
        stakeholderId: 'investor',
        reaction: 'Reskilling expenses delay EBITDA inflection. We need proof this phased plan accelerates by next quarter.',
        trustDelta: -6,
        resultingStance: 'concerned',
      },
      {
        stakeholderId: 'employee',
        reaction: 'The Skill Bridge Academy gives associates tangible security. Floor supervisors are cooperating with the pilot.',
        trustDelta: 14,
        resultingStance: 'supportive',
      },
      {
        stakeholderId: 'customer',
        reaction: 'Keeping human concierge staff alongside smart checkout has been warmly received by family shoppers.',
        trustDelta: 10,
        resultingStance: 'supportive',
      },
      {
        stakeholderId: 'operations',
        reaction: 'Phased 60-store staging lets us clean ERP master data before scaling nationwide. Solid engineering cadence.',
        trustDelta: 11,
        resultingStance: 'supportive',
      },
    ],
    butterflyDirectEffects: [
      '60-store AI demand-forecasting pilot launched with clean ERP sandboxing',
      '₹65 Cr committed to Skill Bridge Academy for 6,000 retail associates',
      'Public DPDP-aligned AI Privacy Notice published across app and stores',
    ],
    butterflySecondaryEffects: [
      'Financial Health dips temporarily to 45, prompting investor scrutiny on payback speed',
      'High workforce alignment creates smoother pilot defect reporting',
    ],
    strategicTags: {
      pace: 'phased',
      ethicalFocus: 86,
      financialFocus: 58,
      longTermFocus: 92,
    },
  },
  {
    id: 'stage1-maintain',
    stage: 1,
    category: 'automation_strategy',
    code: 'C',
    title: 'Maintain Existing Operations',
    subtitle: 'Freeze AI automation capex and focus on manual retail process tuning',
    description:
      'Halt all new AI automation deployments for 12 months, preserve existing store staffing models, and rely on vendor discount renegotiations and manual store audits to protect cash.',
    expectedBenefits: [
      'Zero immediate AI implementation capex or ERP outage risk',
      'Short-term relief among store staff fearing job displacement',
      'Preserves familiar high-touch retail workflows in Tier-2 cities',
    ],
    potentialRisks: [
      'Severe investor backlash over lack of modernisation strategy',
      'Widening efficiency and fulfilment cost gap against agile rivals',
      'Growing perception of brand stagnation among younger urban shoppers',
    ],
    shortTermImplications:
      'Short-term employee relief is overshadowed by declining financial health, falling efficiency, and sharp investor alarm.',
    longTermImplications:
      'Risks structural irrelevance and deeper painful restructuring later once cash buffers are depleted.',
    implementationConsiderations:
      'Easy to execute operationally today, but leaves underlying unit-economics problems unsolved.',
    estimatedTimeHours: 24,
    kpiDeltas: {
      financialHealth: -11,
      employeeTrust: 10,
      customerSatisfaction: -4,
      brandReputation: -7,
      operationalEfficiency: -10,
    },
    stakeholderTrustDeltas: {
      investor: -20,
      employee: 12,
      customer: -4,
      operations: -11,
    },
    stakeholderReactions: [
      {
        stakeholderId: 'investor',
        reaction: 'Freezing transformation while competitors automate is unacceptable. Horizon Capital is calling an emergency board review.',
        trustDelta: -20,
        resultingStance: 'critical',
      },
      {
        stakeholderId: 'employee',
        reaction: 'Staff are relieved layoffs are off the table today, though senior associates worry what happens when margins tighten further.',
        trustDelta: 12,
        resultingStance: 'supportive',
      },
      {
        stakeholderId: 'customer',
        reaction: 'Out-of-stock rates on fast-moving SKUs are rising compared to quick-commerce rivals.',
        trustDelta: -4,
        resultingStance: 'cautious',
      },
      {
        stakeholderId: 'operations',
        reaction: 'Manual forecasting cannot fix a 14-hub picking bottleneck. Unit fulfilment costs continue creeping upward.',
        trustDelta: -11,
        resultingStance: 'critical',
      },
    ],
    butterflyDirectEffects: [
      'All AI automation vendor contracts suspended for 12 months',
      '100% of current store rosters preserved without restructuring',
      'Manual spreadsheet replenishment retained across 14 regional hubs',
    ],
    butterflySecondaryEffects: [
      'Financial Health drops into critical zone (37), triggering investor intervention',
      'Operational Efficiency drops to 34 as hub congestion worsens',
    ],
    strategicTags: {
      pace: 'conservative',
      ethicalFocus: 62,
      financialFocus: 28,
      longTermFocus: 30,
    },
  },

  // =========================================================================
  // STAGE 2: HOURS 24-48 — ADAPTIVE GOVERNANCE & EXECUTION RESPONSE
  // =========================================================================
  {
    id: 'stage2-trust-charter',
    stage: 2,
    category: 'governance_and_margin',
    code: 'A',
    title: 'Human-in-the-Loop & Data Charter',
    subtitle: 'Enforce strict AI privacy guardrails and co-managed store transitions',
    description:
      'Institute mandatory human oversight for all customer-facing AI, delete non-essential shopper telemetry, and establish joint management-worker deployment committees across hubs.',
    expectedBenefits: [
      'Substantially rebuilds customer trust and brand integrity',
      'De-escalates workforce grievances and improves shop-floor cooperation',
      'Reduces regulatory and reputational liability under Indian privacy rules',
    ],
    potentialRisks: [
      'Compliance audits slow deployment velocity by 15%',
      'Margin expansion takes longer to materialise on the P&L',
    ],
    shortTermImplications:
      'Strong uplift in Employee Trust, Customer Satisfaction, and Brand Reputation; mild short-term pressure on operational speed and margins.',
    longTermImplications:
      'Creates durable social licence for enterprise AI scaling in Stage 3 and beyond.',
    implementationConsiderations:
      'Requires dedicated compliance engineering hours and rapid store-manager training.',
    estimatedTimeHours: 24,
    kpiDeltas: {
      financialHealth: -2,
      employeeTrust: 12,
      customerSatisfaction: 11,
      brandReputation: 10,
      operationalEfficiency: -2,
    },
    stakeholderTrustDeltas: {
      investor: -4,
      employee: 15,
      customer: 16,
      operations: 4,
    },
    stakeholderReactions: [
      {
        stakeholderId: 'investor',
        reaction: 'Governance discipline avoids regulatory fines, though we expect offsetting cost efficiencies in Stage 3.',
        trustDelta: -4,
        resultingStance: 'cautious',
      },
      {
        stakeholderId: 'employee',
        reaction: 'Joint deployment committees give workers an actual voice in how tools affect daily shifts.',
        trustDelta: 15,
        resultingStance: 'supportive',
      },
      {
        stakeholderId: 'customer',
        reaction: 'Zero-dark-pattern checkout and explicit data deletion rules set a benchmark for Indian retail.',
        trustDelta: 16,
        resultingStance: 'supportive',
      },
      {
        stakeholderId: 'operations',
        reaction: 'Clearer escalation paths cut exception tickets, even with extra compliance checks.',
        trustDelta: 4,
        resultingStance: 'cautious',
      },
    ],
    butterflyDirectEffects: [
      'Non-essential customer camera tracking purged across all pilot stores',
      'Joint Worker-Management AI Committees seated in 14 regional hubs',
      'Mandatory human concierge desk retained at every metro store exit',
    ],
    butterflySecondaryEffects: [
      'Customer backlash subsides and brand NPS rebounds strongly',
      'Investors watch Stage 3 closely for concrete EBITDA recovery',
    ],
    strategicTags: {
      pace: 'phased',
      ethicalFocus: 94,
      financialFocus: 45,
      longTermFocus: 88,
    },
  },
  {
    id: 'stage2-margin-sprint',
    stage: 2,
    category: 'governance_and_margin',
    code: 'B',
    title: 'Margin Protection & Supply Chain Sprint',
    subtitle: 'Prioritise high-ROI warehouse AI and supplier SLA penalties',
    description:
      'Redirect capital exclusively toward back-office warehouse routing AI, renegotiate top-50 FMCG vendor credit terms, and pause customer-facing gimmicks to protect gross margins.',
    expectedBenefits: [
      'Rapid boost to Financial Health and working-capital liquidity',
      'Meaningful warehouse picking efficiency improvements',
      'Reassures institutional investors of fiscal discipline',
    ],
    potentialRisks: [
      'Store-level staff feel overlooked as back-office cost pressure rises',
      'Supplier friction may briefly delay niche inventory assortments',
    ],
    shortTermImplications:
      'Strong Financial Health and Operational Efficiency gains; slight strain on employee morale and customer assortment satisfaction.',
    longTermImplications:
      'Strengthens balance sheet resilience to fund disciplined investments in Stage 3.',
    implementationConsiderations:
      'Procurement and logistics teams must coordinate tightly to prevent stockouts.',
    estimatedTimeHours: 24,
    kpiDeltas: {
      financialHealth: 13,
      employeeTrust: -5,
      customerSatisfaction: -3,
      brandReputation: 2,
      operationalEfficiency: 11,
    },
    stakeholderTrustDeltas: {
      investor: 15,
      employee: -6,
      customer: -3,
      operations: 12,
    },
    stakeholderReactions: [
      {
        stakeholderId: 'investor',
        reaction: 'Focusing AI on warehouse unit economics and working capital is exactly what the balance sheet needed.',
        trustDelta: 15,
        resultingStance: 'supportive',
      },
      {
        stakeholderId: 'employee',
        reaction: 'Warehouse KPI targets tightened abruptly without clarity on store transition funding.',
        trustDelta: -6,
        resultingStance: 'concerned',
      },
      {
        stakeholderId: 'customer',
        reaction: 'Core essentials remain well-stocked, though specialty SKU variety narrowed temporarily.',
        trustDelta: -3,
        resultingStance: 'cautious',
      },
      {
        stakeholderId: 'operations',
        reaction: 'Focusing purely on backend hub routing cut dock-to-shelf latency by 19%. Clean engineering win.',
        trustDelta: 12,
        resultingStance: 'supportive',
      },
    ],
    butterflyDirectEffects: [
      'AI route-optimisation deployed across 14 regional fulfilment centres',
      '₹95 Cr working capital unlocked via supplier credit-term renegotiation',
      'Non-core storefront tech pilots paused to eliminate cash burn',
    ],
    butterflySecondaryEffects: [
      'Financial Health recovers strongly, easing investor pressure',
      'Tighter warehouse quotas require attention to prevent staff burnout',
    ],
    strategicTags: {
      pace: 'rapid',
      ethicalFocus: 50,
      financialFocus: 92,
      longTermFocus: 70,
    },
  },
  {
    id: 'stage2-transition-guarantee',
    stage: 2,
    category: 'governance_and_margin',
    code: 'C',
    title: 'Workforce Stability & Hybrid Service Pact',
    subtitle: 'Guarantee 18-month employment protection and redeploy staff to service hubs',
    description:
      'Issue a binding 18-month no-involuntary-layoff pledge while redeploying store cashiers into omnichannel fulfilment, assisted shopping, and local delivery dispatch roles.',
    expectedBenefits: [
      'Major boost to Employee Trust and retention of veteran store managers',
      'Elevated Customer Satisfaction via high-touch human-assisted omnichannel service',
      'Positive national media coverage strengthening Brand Reputation',
    ],
    potentialRisks: [
      'Short-term payroll rigidity limits immediate EBITDA expansion',
      'Requires intensive retraining to prevent redeployed staff bottlenecks',
    ],
    shortTermImplications:
      'Surging employee and customer goodwill; modest near-term financial pressure requiring disciplined revenue growth.',
    longTermImplications:
      'Turns store staff into a competitive omnichannel fulfilment advantage if utilisation targets are met.',
    implementationConsiderations:
      'Operations must rapidly train redeployed cashiers on handheld picking devices.',
    estimatedTimeHours: 24,
    kpiDeltas: {
      financialHealth: -5,
      employeeTrust: 15,
      customerSatisfaction: 8,
      brandReputation: 9,
      operationalEfficiency: 3,
    },
    stakeholderTrustDeltas: {
      investor: -9,
      employee: 18,
      customer: 9,
      operations: 2,
    },
    stakeholderReactions: [
      {
        stakeholderId: 'investor',
        reaction: 'An 18-month payroll lock limits downside agility. Store productivity per square foot must rise fast to justify it.',
        trustDelta: -9,
        resultingStance: 'concerned',
      },
      {
        stakeholderId: 'employee',
        reaction: 'The employment pact restored confidence overnight. Associates are volunteering for omnichannel dispatch training.',
        trustDelta: 18,
        resultingStance: 'supportive',
      },
      {
        stakeholderId: 'customer',
        reaction: 'Store assistance and click-and-collect handover speeds feel noticeably warmer and more reliable.',
        trustDelta: 9,
        resultingStance: 'supportive',
      },
      {
        stakeholderId: 'operations',
        reaction: 'Redeploying cashiers to micro-fulfilment helps clear order backlogs, though training takes active supervision.',
        trustDelta: 2,
        resultingStance: 'cautious',
      },
    ],
    butterflyDirectEffects: [
      'Binding 18-month no-layoff pact signed with Workforce Council',
      '2,400 checkout staff cross-trained into omnichannel store-fulfilment leads',
      'Press briefing positions BharatNext as a humane retail moderniser',
    ],
    butterflySecondaryEffects: [
      'Workforce grievances resolve, freeing leadership bandwidth',
      'Investor focus intensifies on Stage 3 financial sustainability',
    ],
    strategicTags: {
      pace: 'phased',
      ethicalFocus: 90,
      financialFocus: 38,
      longTermFocus: 82,
    },
  },

  // =========================================================================
  // STAGE 3: HOURS 48-72 — BOARD RESOLUTION & INSTITUTIONAL COMPACT
  // =========================================================================
  {
    id: 'stage3-balanced-compact',
    stage: 3,
    category: 'institutional_compact',
    code: 'A',
    title: 'Publish 3-Year Balanced Transformation Compact',
    subtitle: 'Tie executive bonuses equally to EBITDA growth, staff reskilling, and NPS',
    description:
      'Present the Board with an integrated 3-year operating compact linking AI automation milestones to measurable margin targets, transparent workforce transition metrics, and audited customer privacy standards.',
    expectedBenefits: [
      'Unifies competing boardroom factions around shared, auditable scorecards',
      'Sustains broad-based gains across financial, brand, and operational dimensions',
      'Demonstrates mature institutional governance at the 72-hour review',
    ],
    potentialRisks: [
      'Multi-objective governance demands sustained leadership discipline post-crisis',
      'Does not deliver the single sharpest short-term margin spike',
    ],
    shortTermImplications:
      'Lifts stability across all five KPIs and closes the 72-hour mandate with balanced stakeholder alignment.',
    longTermImplications:
      'Positions BharatNext Retail for resilient multi-year compounding growth.',
    implementationConsiderations:
      'Requires quarterly board audit disclosures across financial and ESG/workforce metrics.',
    estimatedTimeHours: 24,
    kpiDeltas: {
      financialHealth: 7,
      employeeTrust: 7,
      customerSatisfaction: 7,
      brandReputation: 8,
      operationalEfficiency: 7,
    },
    stakeholderTrustDeltas: {
      investor: 8,
      employee: 9,
      customer: 9,
      operations: 8,
    },
    stakeholderReactions: [
      {
        stakeholderId: 'investor',
        reaction: 'Tying automation milestones to audited EBITDA triggers gives institutional capital real visibility.',
        trustDelta: 8,
        resultingStance: 'supportive',
      },
      {
        stakeholderId: 'employee',
        reaction: 'Embedding reskilling metrics in executive accountability ensures workforce commitments endure beyond this week.',
        trustDelta: 9,
        resultingStance: 'supportive',
      },
      {
        stakeholderId: 'customer',
        reaction: 'Independent NPS and privacy audits anchor customer trust at the board table.',
        trustDelta: 9,
        resultingStance: 'supportive',
      },
      {
        stakeholderId: 'operations',
        reaction: 'Realistic quarterly engineering gates prevent future rushed cutovers.',
        trustDelta: 8,
        resultingStance: 'supportive',
      },
    ],
    butterflyDirectEffects: [
      'Balanced Executive Scorecard ratified by BharatNext Board of Directors',
      'Quarterly AI & Workforce Audit Committee chartered',
      'Unified transformation roadmap communicated to 320 stores',
    ],
    butterflySecondaryEffects: [
      'Cross-stakeholder confidence converges toward operational stability',
      'Institutional rating outlook shifts from Negative to Stable',
    ],
    strategicTags: {
      pace: 'phased',
      ethicalFocus: 88,
      financialFocus: 76,
      longTermFocus: 95,
    },
  },
  {
    id: 'stage3-profit-mandate',
    stage: 3,
    category: 'institutional_compact',
    code: 'B',
    title: 'Commit to Lean AI & Strict Quarterly Margin Mandate',
    subtitle: 'Accelerate automated store formats and trim underperforming retail footprint',
    description:
      'Commit the Board to an aggressive 18% operating cost reduction target via full dark-store automation and closure of 28 chronically loss-making outlets.',
    expectedBenefits: [
      'Delivers maximum near-term Financial Health and Operational Efficiency upside',
      'Wins emphatic backing from growth and institutional equity investors',
    ],
    potentialRisks: [
      'Triggers significant employee trust erosion and negative local press',
      'Store closures may alienate loyal neighbourhood shoppers in affected towns',
    ],
    shortTermImplications:
      'Strong Financial Health and Operational Efficiency surge; sharp drop in Employee Trust and Brand Reputation.',
    longTermImplications:
      'Creates a leaner, high-margin retail core at the cost of protracted labour and community friction.',
    implementationConsiderations:
      'Must pair store exits with statutory severance and transparent customer migration.',
    estimatedTimeHours: 24,
    kpiDeltas: {
      financialHealth: 15,
      employeeTrust: -14,
      customerSatisfaction: -5,
      brandReputation: -8,
      operationalEfficiency: 12,
    },
    stakeholderTrustDeltas: {
      investor: 18,
      employee: -16,
      customer: -6,
      operations: 5,
    },
    stakeholderReactions: [
      {
        stakeholderId: 'investor',
        reaction: 'Closing loss-making leases and doubling down on dark-store AI puts BharatNext back on an institutional growth footing.',
        trustDelta: 18,
        resultingStance: 'supportive',
      },
      {
        stakeholderId: 'employee',
        reaction: 'Store closures and lean cost mandates reopen deep wounds across the workforce.',
        trustDelta: -16,
        resultingStance: 'critical',
      },
      {
        stakeholderId: 'customer',
        reaction: 'Long-time neighbourhood shoppers in 28 localities are frustrated by sudden outlet shutdowns.',
        trustDelta: -6,
        resultingStance: 'concerned',
      },
      {
        stakeholderId: 'operations',
        reaction: 'Consolidating inventory into automated dark stores sharply improves hub unit economics.',
        trustDelta: 5,
        resultingStance: 'supportive',
      },
    ],
    butterflyDirectEffects: [
      '28 loss-making retail leases slated for accelerated exit',
      'Dark-store micro-fulfilment AI scaled to 12 metro clusters',
      '18% OpEx reduction covenant signed with lead institutional investors',
    ],
    butterflySecondaryEffects: [
      'Shareholder confidence rebounds sharply while workforce unrest requires ongoing management',
    ],
    strategicTags: {
      pace: 'rapid',
      ethicalFocus: 35,
      financialFocus: 96,
      longTermFocus: 62,
    },
  },
  {
    id: 'stage3-ethics-oversight',
    stage: 3,
    category: 'institutional_compact',
    code: 'C',
    title: 'Establish Independent AI Ethics & Customer Trust Charter',
    subtitle: 'Position BharatNext as India’s transparent, worker-first retail standard',
    description:
      'Establish an external Consumer & Workforce Ethics Council with veto power over automated surveillance and algorithmic scheduling, prioritising long-term brand equity.',
    expectedBenefits: [
      'Maximises Employee Trust, Customer Satisfaction, and Brand Reputation',
      'Differentiates BharatNext as a trusted national household brand',
    ],
    potentialRisks: [
      'Slower operational iteration and investor frustration over softer margin guidance',
      'External council vetoes could delay competitive tech launches',
    ],
    shortTermImplications:
      'Exceptional goodwill among employees, customers, and regulators; modest financial pressure from slower cost cutting.',
    longTermImplications:
      'Builds an enduring trust moat that lowers customer acquisition and staff attrition costs over time.',
    implementationConsiderations:
      'Needs disciplined financial guardrails so ethical governance remains commercially viable.',
    estimatedTimeHours: 24,
    kpiDeltas: {
      financialHealth: -4,
      employeeTrust: 14,
      customerSatisfaction: 13,
      brandReputation: 14,
      operationalEfficiency: -2,
    },
    stakeholderTrustDeltas: {
      investor: -10,
      employee: 16,
      customer: 17,
      operations: -3,
    },
    stakeholderReactions: [
      {
        stakeholderId: 'investor',
        reaction: 'Granting an external council veto rights over automation raises serious governance and margin-velocity concerns.',
        trustDelta: -10,
        resultingStance: 'critical',
      },
      {
        stakeholderId: 'employee',
        reaction: 'Workers finally have structural protection against opaque algorithmic management.',
        trustDelta: 16,
        resultingStance: 'supportive',
      },
      {
        stakeholderId: 'customer',
        reaction: 'Independent privacy oversight cements BharatNext as a leader in ethical Indian commerce.',
        trustDelta: 17,
        resultingStance: 'supportive',
      },
      {
        stakeholderId: 'operations',
        reaction: 'External sign-offs add approval latency to store tech patches, though morale on the floor is high.',
        trustDelta: -3,
        resultingStance: 'cautious',
      },
    ],
    butterflyDirectEffects: [
      'Independent AI Ethics & Privacy Council chartered with formal audit powers',
      'Algorithmic shift-scheduling replaced with co-designed predictable rosters',
      'National transparency report released to shoppers and media',
    ],
    butterflySecondaryEffects: [
      'Brand trust reaches industry-leading levels while investors demand tighter cost discipline',
    ],
    strategicTags: {
      pace: 'conservative',
      ethicalFocus: 96,
      financialFocus: 35,
      longTermFocus: 86,
    },
  },
];

export function getOptionsForStage(stage: 1 | 2 | 3): DecisionOption[] {
  return DECISION_OPTIONS.filter((opt) => opt.stage === stage);
}

export function getOptionById(optionId: string): DecisionOption | undefined {
  return DECISION_OPTIONS.find((opt) => opt.id === optionId);
}

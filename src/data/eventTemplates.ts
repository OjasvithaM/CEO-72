import { KPIValues, SimulationStage, StakeholderId } from '../types/simulation';

export interface EventTemplate {
  templateId: string;
  title: string;
  category: 'workforce' | 'customer' | 'investor' | 'operations' | 'market';
  severity: 'nominal' | 'advisory' | 'elevated' | 'critical';
  description: string;
  triggerConditionLabel: string;
  affectedKpis: Partial<KPIValues>;
  checkTrigger: (params: {
    kpis: KPIValues;
    stage: SimulationStage;
    hoursElapsed: number;
    lastOptionId?: string;
  }) => { triggered: boolean; reason: string };
  actionOptions: {
    id: string;
    label: string;
    hoursCost: number;
    kpiAdjustments: Partial<KPIValues>;
    trustAdjustments: Partial<Record<StakeholderId, number>>;
    outcomeNote: string;
  }[];
}

export const EVENT_TEMPLATES: EventTemplate[] = [
  {
    templateId: 'workforce-slowdown',
    title: 'Internal Workforce Slowdown & Union Grievance Notice',
    category: 'workforce',
    severity: 'critical',
    description:
      'Store supervisors and warehouse pickers across Bengaluru and Pune hubs have filed a formal grievance citing sudden automation displacement and lack of transition transparency.',
    triggerConditionLabel: 'Employee Trust < 46',
    affectedKpis: {
      employeeTrust: -4,
      operationalEfficiency: -5,
    },
    checkTrigger: ({ kpis }) => {
      if (kpis.employeeTrust < 46) {
        return {
          triggered: true,
          reason: `Employee Trust fell to ${kpis.employeeTrust}/100 (below 46 safety threshold), sparking coordinated union grievance notices.`,
        };
      }
      return { triggered: false, reason: '' };
    },
    actionOptions: [
      {
        id: 'townhall-guarantee',
        label: 'Convene Emergency Townhall & Reskilling Pledge',
        hoursCost: 6,
        kpiAdjustments: { employeeTrust: 7, financialHealth: -2, brandReputation: 3 },
        trustAdjustments: { employee: 10, investor: -3 },
        outcomeNote: 'Direct CEO engagement and reskilling guarantees de-escalated the Pune and Bengaluru slowdown.',
      },
      {
        id: 'hub-incentive',
        label: 'Authorise Retention Bonus for Core Hub Teams',
        hoursCost: 4,
        kpiAdjustments: { employeeTrust: 5, financialHealth: -4, operationalEfficiency: 3 },
        trustAdjustments: { employee: 6, operations: 4, investor: -4 },
        outcomeNote: 'Targeted retention incentives stabilised shift attendance at the cost of ₹18 Cr quarterly bonus outlay.',
      },
    ],
  },
  {
    templateId: 'customer-privacy-escalation',
    title: 'Customer Escalation: Checkout Friction & Privacy Backlash',
    category: 'customer',
    severity: 'elevated',
    description:
      'Consumer advocacy groups and social media threads are highlighting long self-checkout queues and unclear biometric/camera data retention policies in flagship stores.',
    triggerConditionLabel: 'Customer Satisfaction < 52',
    affectedKpis: {
      customerSatisfaction: -4,
      brandReputation: -5,
    },
    checkTrigger: ({ kpis }) => {
      if (kpis.customerSatisfaction < 52) {
        return {
          triggered: true,
          reason: `Customer Satisfaction dropped to ${kpis.customerSatisfaction}/100 (below 52 threshold), driving public complaints over service and data privacy.`,
        };
      }
      return { triggered: false, reason: '' };
    },
    actionOptions: [
      {
        id: 'privacy-charter',
        label: 'Publish Immediate Opt-Out & Reopen Assisted Lanes',
        hoursCost: 6,
        kpiAdjustments: { customerSatisfaction: 8, brandReputation: 6, operationalEfficiency: -2 },
        trustAdjustments: { customer: 11, employee: 4 },
        outcomeNote: 'Restoring assisted lanes and clear data opt-out controls halted loyalty app churn.',
      },
      {
        id: 'loyalty-credit',
        label: 'Issue Service Recovery Credits to Affected Shoppers',
        hoursCost: 4,
        kpiAdjustments: { customerSatisfaction: 5, financialHealth: -3, brandReputation: 3 },
        trustAdjustments: { customer: 7, investor: -2 },
        outcomeNote: 'Targeted goodwill vouchers cushioned churn among top-tier loyalty members.',
      },
    ],
  },
  {
    templateId: 'investor-margin-review',
    title: 'Emergency Institutional Investor Margin Review',
    category: 'investor',
    severity: 'critical',
    description:
      'Lead institutional investors have requested an unscheduled capital-efficiency review, citing weak EBITDA trajectory and unhedged operating overhead.',
    triggerConditionLabel: 'Financial Health < 46',
    affectedKpis: {
      financialHealth: -3,
      brandReputation: -3,
    },
    checkTrigger: ({ kpis }) => {
      if (kpis.financialHealth < 46) {
        return {
          triggered: true,
          reason: `Financial Health fell to ${kpis.financialHealth}/100 (below 46 threshold), triggering an emergency institutional capital review.`,
        };
      }
      return { triggered: false, reason: '' };
    },
    actionOptions: [
      {
        id: 'capex-discipline',
        label: 'Present Audited Working-Capital & SKU Rationalisation Plan',
        hoursCost: 6,
        kpiAdjustments: { financialHealth: 8, operationalEfficiency: 4, employeeTrust: -2 },
        trustAdjustments: { investor: 10, operations: 4, employee: -3 },
        outcomeNote: 'Cutting low-velocity SKUs and tightening receivables reassured Horizon Capital.',
      },
      {
        id: 'board-briefing',
        label: 'Negotiate 90-Day Milestone Covenant with Lead Funds',
        hoursCost: 4,
        kpiAdjustments: { financialHealth: 4, brandReputation: 2 },
        trustAdjustments: { investor: 6 },
        outcomeNote: 'Lead investors agreed to a 90-day operational milestone window pending Stage 3 execution.',
      },
    ],
  },
  {
    templateId: 'supply-chain-bottleneck',
    title: 'Regional Fulfilment Bottleneck & Stockout Alert',
    category: 'operations',
    severity: 'elevated',
    description:
      'Picking latency across West and South regional hubs has spiked 22%, leaving high-demand grocery and electronics aisles understocked during peak evening hours.',
    triggerConditionLabel: 'Operational Efficiency < 46',
    affectedKpis: {
      operationalEfficiency: -4,
      customerSatisfaction: -4,
    },
    checkTrigger: ({ kpis }) => {
      if (kpis.operationalEfficiency < 46) {
        return {
          triggered: true,
          reason: `Operational Efficiency stands at ${kpis.operationalEfficiency}/100 (below 46 threshold), causing regional hub stockouts.`,
        };
      }
      return { triggered: false, reason: '' };
    },
    actionOptions: [
      {
        id: 'erp-hotfix',
        label: 'Deploy Dedicated Engineering & Routing Patch Across Hubs',
        hoursCost: 6,
        kpiAdjustments: { operationalEfficiency: 9, customerSatisfaction: 4, financialHealth: -2 },
        trustAdjustments: { operations: 10, customer: 4 },
        outcomeNote: 'Emergency ERP routing patch cleared 82% of delayed hub manifests within 6 hours.',
      },
      {
        id: 'third-party-logistics',
        label: 'Activate Surge 3PL Partners for Metro Replenishment',
        hoursCost: 4,
        kpiAdjustments: { operationalEfficiency: 6, customerSatisfaction: 5, financialHealth: -4 },
        trustAdjustments: { operations: 5, customer: 6, investor: -3 },
        outcomeNote: 'Temporary 3PL carriers restored shelf availability quickly while compressing near-term margin.',
      },
    ],
  },
  {
    templateId: 'competitor-price-war',
    title: 'Quick-Commerce Rival Launches Metro Flash-Delivery Blitz',
    category: 'market',
    severity: 'advisory',
    description:
      'A funded quick-commerce competitor has launched 12-minute zero-fee delivery campaigns across BharatNext’s top 8 metro catchments, testing customer stickiness.',
    triggerConditionLabel: 'Stage 2+ Market Pressure',
    affectedKpis: {
      customerSatisfaction: -2,
      brandReputation: -2,
    },
    checkTrigger: ({ stage, hoursElapsed }) => {
      if (stage >= 2 && hoursElapsed >= 24) {
        return {
          triggered: true,
          reason: 'At Hour 24+, market competitors reacted to BharatNext’s transition window with aggressive metro promotions.',
        };
      }
      return { triggered: false, reason: '' };
    },
    actionOptions: [
      {
        id: 'omnichannel-pickup',
        label: 'Launch 30-Minute Guaranteed Store Pickup Promise',
        hoursCost: 6,
        kpiAdjustments: { customerSatisfaction: 6, brandReputation: 5, operationalEfficiency: 2 },
        trustAdjustments: { customer: 8, operations: 4 },
        outcomeNote: 'Leveraging 320 physical stores as rapid pickup nodes countered rival delivery promos profitably.',
      },
      {
        id: 'selective-price-match',
        label: 'Target Price-Match on Top 200 Essential Household SKUs',
        hoursCost: 4,
        kpiAdjustments: { customerSatisfaction: 4, brandReputation: 3, financialHealth: -3 },
        trustAdjustments: { customer: 6, investor: -2 },
        outcomeNote: 'Selective basket matching protected metro footfall without sparking a destructive broad price war.',
      },
    ],
  },
];

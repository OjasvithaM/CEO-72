import { KPIKey, NewsBulletin, SimulationStage } from '../types/simulation';

export const KPI_META: Record<
  KPIKey,
  { label: string; shortLabel: string; description: string }
> = {
  financialHealth: {
    label: 'Financial Health',
    shortLabel: 'Financial',
    description: 'Operating margin, liquidity runway, and investor return trajectory.',
  },
  employeeTrust: {
    label: 'Employee Trust',
    shortLabel: 'Workforce',
    description: 'Store and warehouse staff morale, retention stability, and union alignment.',
  },
  customerSatisfaction: {
    label: 'Customer Satisfaction',
    shortLabel: 'Customer',
    description: 'Omnichannel checkout experience, service reliability, and data privacy confidence.',
  },
  brandReputation: {
    label: 'Brand Reputation',
    shortLabel: 'Brand',
    description: 'Public perception, media sentiment, and institutional credibility across India.',
  },
  operationalEfficiency: {
    label: 'Operational Efficiency',
    shortLabel: 'Operations',
    description: 'Supply-chain throughput, inventory turnover, and store fulfilment speed.',
  },
};

export const STAGE_METADATA: Record<
  SimulationStage,
  {
    title: string;
    hourWindow: string;
    objective: string;
    briefing: string;
  }
> = {
  1: {
    title: 'Stage 1 — The Crisis Emerges',
    hourWindow: 'Hours 0–24',
    objective: 'Establish BharatNext Retail’s core AI transformation posture.',
    briefing:
      'Quarterly margins fell 340 bps while quick-commerce rivals gained 4.2% metro share. Investors demand immediate automation savings, while 18,400 store and hub employees fear mass displacement.',
  },
  2: {
    title: 'Stage 2 — Decisions Take Effect',
    hourWindow: 'Hours 24–48',
    objective: 'Manage operational rollout friction, stakeholder reactions, and governance.',
    briefing:
      'Initial automation directives are hitting stores and regional fulfilment centres. Stakeholder reactions and real-world bottlenecks are surfacing across key zones.',
  },
  3: {
    title: 'Stage 3 — Consequences & Resolution',
    hourWindow: 'Hours 48–72',
    objective: 'Stabilise cumulative consequences and lock in the final board compact.',
    briefing:
      'The Board of Directors convenes at Hour 72 to evaluate BharatNext Retail’s stability, ethical integrity, and long-term competitiveness.',
  },
};

export const INITIAL_NEWS_FEED: NewsBulletin[] = [
  {
    id: 'news-01',
    hour: 0,
    stage: 1,
    headline: 'BharatNext Retail Board Grants New CEO 72-Hour Turnaround Mandate',
    source: 'Mint Business Wire',
    tone: 'warning',
    summary:
      'Following consecutive margin compression across 320 stores, institutional shareholders expect a decisive AI and supply-chain roadmap within 72 hours.',
  },
  {
    id: 'news-02',
    hour: 0,
    stage: 1,
    headline: 'Retail Staff Association Requests Clarity on Warehouse Automation',
    source: 'Bengaluru Labour Chronicle',
    tone: 'critical',
    summary:
      'Worker representatives across Karnataka and Maharashtra hubs seek binding commitments on reskilling and job security prior to software rollouts.',
  },
  {
    id: 'news-03',
    hour: 0,
    stage: 1,
    headline: 'Consumer Watchdog Flags Personalised Retail Telemetry Concerns',
    source: 'India Digital Trust Review',
    tone: 'neutral',
    summary:
      'Shopper advocacy groups are closely watching how legacy Indian retailers handle consent in automated checkout and loyalty analytics.',
  },
];

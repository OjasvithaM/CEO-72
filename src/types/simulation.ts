export type KPIKey =
  | 'financialHealth'
  | 'employeeTrust'
  | 'customerSatisfaction'
  | 'brandReputation'
  | 'operationalEfficiency';

export type KPIValues = Record<KPIKey, number>;

export interface KPIState {
  values: KPIValues;
  previous: KPIValues;
  explanations: Record<KPIKey, string>;
}

export type StakeholderId = 'investor' | 'employee' | 'customer' | 'operations';

export type StakeholderStance = 'supportive' | 'cautious' | 'concerned' | 'critical';

export interface Stakeholder {
  id: StakeholderId;
  name: string;
  role: string;
  organisation: string;
  avatarUrl: string;
  personality: string;
  communicationStyle: string;
  priorities: string[];
  currentPosition: string;
  mainConcern: string;
  trustLevel: number;
  previousTrustLevel: number;
  latestStatement: string;
  stance: StakeholderStance;
}

export type SimulationStage = 1 | 2 | 3;

export type CrisisSeverity = 'contained' | 'elevated' | 'severe' | 'critical';

export interface KPIHistoryPoint {
  hour: number;
  label: string;
  financialHealth: number;
  employeeTrust: number;
  customerSatisfaction: number;
  brandReputation: number;
  operationalEfficiency: number;
  stabilityIndex: number;
}

export interface CompanyState {
  companyName: string;
  industry: string;
  headquarters: string;
  revenueScale: string;
  employeesCount: number;
  storesCount: number;
  stage: SimulationStage;
  hoursRemaining: number;
  hoursElapsed: number;
  status: 'active' | 'completed';
  stabilityIndex: number;
  crisisSeverity: CrisisSeverity;
  crisisSummary: string;
  kpis: KPIState;
  kpiHistory: KPIHistoryPoint[];
}

export type DecisionCategory =
  | 'automation_strategy'
  | 'governance_and_margin'
  | 'institutional_compact';

export interface DecisionStakeholderReaction {
  stakeholderId: StakeholderId;
  reaction: string;
  trustDelta: number;
  resultingStance: StakeholderStance;
}

export interface DecisionOption {
  id: string;
  stage: SimulationStage;
  category: DecisionCategory;
  code: 'A' | 'B' | 'C';
  title: string;
  subtitle: string;
  description: string;
  expectedBenefits: string[];
  potentialRisks: string[];
  shortTermImplications: string;
  longTermImplications: string;
  implementationConsiderations: string;
  estimatedTimeHours: number;
  kpiDeltas: KPIValues;
  stakeholderTrustDeltas: Record<StakeholderId, number>;
  stakeholderReactions: DecisionStakeholderReaction[];
  butterflyDirectEffects: string[];
  butterflySecondaryEffects: string[];
  strategicTags: {
    pace: 'rapid' | 'phased' | 'conservative';
    ethicalFocus: number;
    financialFocus: number;
    longTermFocus: number;
  };
}

export interface SimulationEvent {
  id: string;
  templateId: string;
  hourTriggered: number;
  stage: SimulationStage;
  title: string;
  category: 'workforce' | 'customer' | 'investor' | 'operations' | 'market';
  severity: 'nominal' | 'advisory' | 'elevated' | 'critical';
  description: string;
  triggerReason: string;
  affectedKpis: Partial<KPIValues>;
  isResolved: boolean;
  resolutionNote?: string;
  actionOptions: {
    id: string;
    label: string;
    hoursCost: number;
    kpiAdjustments: Partial<KPIValues>;
    trustAdjustments: Partial<Record<StakeholderId, number>>;
    outcomeNote: string;
  }[];
}

export interface ButterflyChainNode {
  id: string;
  sourceType?: 'decision' | 'negotiation';
  decisionId: string;
  decisionTitle: string;
  optionCode: 'A' | 'B' | 'C' | 'N';
  stage: SimulationStage;
  hour: number;
  directConsequences: string[];
  kpiChanges: {
    key: KPIKey;
    label: string;
    delta: number;
    newValue: number;
    reason: string;
  }[];
  stakeholderReactions: {
    stakeholderId: StakeholderId;
    name: string;
    role: string;
    trustDelta: number;
    newTrust: number;
    reaction: string;
  }[];
  triggeredCrisis: {
    eventId: string;
    title: string;
    severity: SimulationEvent['severity'];
    reason: string;
  } | null;
}

export interface Decision {
  decisionId: string;
  stage: SimulationStage;
  hourMade: number;
  option: DecisionOption;
  outcomeSummary: string;
  kpiBefore: KPIValues;
  kpiAfter: KPIValues;
  appliedDeltas: KPIValues;
  triggeredEvents: string[];
}

export interface BoardroomMessage {
  id: string;
  stakeholderId: StakeholderId;
  sender: 'ceo' | 'stakeholder';
  content: string;
  timestampHour: number;
  createdAt: string;
  source: 'gemini' | 'demo_fallback' | 'ceo_input';
  stanceSnapshot?: string;
  keyRiskHighlighted?: string;
}

export interface NewsBulletin {
  id: string;
  hour: number;
  stage: SimulationStage;
  headline: string;
  source: string;
  tone: 'neutral' | 'warning' | 'positive' | 'critical';
  summary: string;
}

export interface SimulationHistory {
  decisions: Decision[];
  events: SimulationEvent[];
  butterflyChains: ButterflyChainNode[];
  boardroomLogs: BoardroomMessage[];
  newsFeed: NewsBulletin[];
}

export type LeadershipDimensionKey =
  | 'strategicThinking'
  | 'ethicalDecisionMaking'
  | 'riskManagement'
  | 'stakeholderAwareness'
  | 'longTermVision';

export interface LeadershipDimension {
  key: LeadershipDimensionKey;
  label: string;
  score: number;
  rationale: string;
  evidence: string[];
}

export interface LeadershipAssessment {
  hasSufficientEvidence: boolean;
  overallScore: number;
  readinessTier: string;
  executiveSummary: string;
  dimensions: LeadershipDimension[];
  strengths: string[];
  areasForImprovement: string[];
  keyDecisionsSummary: {
    stage: SimulationStage;
    hour: number;
    title: string;
    impactSummary: string;
  }[];
  recommendations: string[];
  generatedAt: string;
}

export interface CounterfactualComparison {
  stageCompared: SimulationStage;
  actualOption: DecisionOption;
  alternativeOption: DecisionOption;
  actualFinalKpis: KPIValues;
  alternativeFinalKpis: KPIValues;
  metricDifferences: {
    key: KPIKey;
    label: string;
    actual: number;
    alternative: number;
    delta: number;
  }[];
  actualStability: number;
  alternativeStability: number;
  actualTrend: KPIHistoryPoint[];
  alternativeTrend: KPIHistoryPoint[];
  stakeholderComparison: {
    stakeholderId: StakeholderId;
    name: string;
    role: string;
    actualTrust: number;
    alternativeTrust: number;
    actualReaction: string;
    alternativeReaction: string;
  }[];
  majorTradeOffs: string[];
  explanation: string;
}

export type PersistenceMode = 'supabase' | 'local_demo' | 'server_local_store';

// ============================================================================
// ECOSYSTEM UPGRADE TYPES: AUTH/RBAC, DEALMASTER, SCENARIO STUDIO, TEACHER COMMAND
// ============================================================================

export type UserRole = 'student' | 'teacher' | 'admin';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  teamName?: string;
  createdAt: string;
}

export type NegotiationCategory =
  | 'investor'
  | 'supplier'
  | 'partner'
  | 'executive'
  | 'customer'
  | 'regulator';

export interface NegotiationStakeholderProfile {
  id: string;
  category: NegotiationCategory;
  name: string;
  role: string;
  organisation: string;
  personality: string;
  objectives: string[];
  constraints: string[];
  preferences: string[];
  flexibility: number; // 0-100
  openingPosition: string;
  linkedSimulationStakeholder: StakeholderId;
  primaryKpiFocus: KPIKey;
  secondaryKpiFocus: KPIKey;
}

export interface NegotiationProposal {
  id: string;
  submittedAt: string;
  headline: string;
  financialCommitment: 'conservative' | 'balanced' | 'aggressive';
  timelineWeeks: number;
  concessionLevel: 'firm' | 'moderate' | 'generous';
  governanceGuarantee: string;
  termsSummary: string;
}

export interface NegotiationMessage {
  id: string;
  sender: 'ceo' | 'stakeholder' | 'system';
  content: string;
  createdAt: string;
  source: 'gemini' | 'demo_fallback' | 'user_input' | 'system';
  counterofferSummary?: string;
  proposal?: NegotiationProposal;
}

export type NegotiationStatus = 'active' | 'accepted' | 'partial' | 'rejected';

export interface NegotiationEvaluation {
  overallScore: number;
  persuasiveClarity: number;
  strategicLeverage: number;
  concessionDiscipline: number;
  empathyAndTrust: number;
  valueCreation: number;
  riskControl: number;
  executiveFeedback: string;
  recommendations: string[];
  source: 'gemini' | 'deterministic_fallback';
}

export interface NegotiationOutcome {
  id: string;
  negotiationId: string;
  stakeholderCategory: NegotiationCategory;
  stakeholderName: string;
  linkedSimulationStakeholder: StakeholderId;
  status: Exclude<NegotiationStatus, 'active'>;
  agreementTerms: string;
  kpiDeltas: KPIValues;
  stakeholderTrustDelta: number;
  summary: string;
  evaluation: NegotiationEvaluation;
  appliedToSimulation: boolean;
  hourApplied: number;
  createdAt: string;
}

export interface NegotiationSession {
  id: string;
  simulationSessionId: string;
  userId?: string;
  stakeholder: NegotiationStakeholderProfile;
  status: NegotiationStatus;
  progressScore: number; // 0-100 readiness to close
  flexibilityRemaining: number; // 0-100
  currentStance: string;
  latestCounteroffer: string | null;
  proposals: NegotiationProposal[];
  messages: NegotiationMessage[];
  outcome: NegotiationOutcome | null;
  createdAt: string;
  updatedAt: string;
}

export type IndustrySector =
  | 'Technology'
  | 'Healthcare'
  | 'Banking & Finance'
  | 'Manufacturing'
  | 'E-commerce'
  | 'Transportation'
  | 'Energy'
  | 'Telecom'
  | 'Retail & Consumer';

export type ScenarioStatus = 'draft' | 'published';

export type ScenarioDifficulty = 'standard' | 'elevated' | 'executive';

export interface ScenarioStageMeta {
  title: string;
  hourWindow: string;
  objective: string;
  briefing: string;
}

export interface ScenarioEventRule {
  templateId: string;
  title: string;
  category: SimulationEvent['category'];
  severity: SimulationEvent['severity'];
  description: string;
  triggerConditionLabel: string;
  triggerRule: {
    type: 'kpi_below' | 'stage_at_least';
    kpiKey?: KPIKey;
    threshold: number;
  };
  affectedKpis: Partial<KPIValues>;
  actionOptions: SimulationEvent['actionOptions'];
}

export interface ScenarioVersion {
  versionNumber: number;
  summary: string;
  updatedAt: string;
  updatedBy: string;
}

export interface CustomScenario {
  id: string;
  title: string;
  industry: IndustrySector;
  region: 'India' | 'International';
  difficulty: ScenarioDifficulty;
  status: ScenarioStatus;
  isSystemBuiltIn?: boolean;
  companyName: string;
  headquarters: string;
  revenueScale: string;
  employeesCount: number;
  storesOrSitesCount: number;
  companyBackground: string;
  initialSituation: string;
  initialKpis: KPIValues;
  kpiExplanations: Record<KPIKey, string>;
  stageMetadata: Record<SimulationStage, ScenarioStageMeta>;
  stakeholders: Record<StakeholderId, Stakeholder>;
  decisionOptions: DecisionOption[]; // 9 options (3 per stage)
  eventRules: ScenarioEventRule[];
  unexpectedDevelopments: string[];
  learningObjectives: string[];
  initialNewsFeed: NewsBulletin[];
  ownerId: string;
  ownerName: string;
  sharedWithUserIds: string[];
  versions: ScenarioVersion[];
  createdAt: string;
  updatedAt: string;
}

export interface SimulationAssignment {
  id: string;
  title: string;
  scenarioId: string;
  scenarioTitle: string;
  teacherId: string;
  teacherName: string;
  targetType: 'student' | 'team';
  assigneeIds: string[];
  assigneeNames: string[];
  difficulty: ScenarioDifficulty;
  deadline: string;
  instructions: string;
  createdAt: string;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  scenarioId: string;
  scenarioTitle: string;
  studentId: string;
  studentName: string;
  teamName?: string;
  simulationSessionId: string;
  status: 'assigned' | 'in_progress' | 'completed';
  hoursElapsed: number;
  stabilityIndex: number;
  overallScore: number;
  readinessTier: string;
  decisionsSummary: {
    stage: SimulationStage;
    optionCode: 'A' | 'B' | 'C';
    title: string;
    hour: number;
  }[];
  negotiationCount: number;
  assessment: LeadershipAssessment | null;
  teacherGrade?: number;
  teacherEvaluationNote?: string;
  evaluatedAt?: string;
  updatedAt: string;
}

export interface SimulationSession {
  id: string;
  createdAt: string;
  updatedAt: string;
  ceoName: string;
  persistenceMode: PersistenceMode;
  scenarioId?: string;
  activeScenario?: CustomScenario;
  assignmentId?: string;
  negotiationOutcomes?: NegotiationOutcome[];
  company: CompanyState;
  stakeholders: Record<StakeholderId, Stakeholder>;
  history: SimulationHistory;
  pendingDecisionStage: SimulationStage | null;
  unreadNotifications: number;
}

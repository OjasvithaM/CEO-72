import {
  AssignmentSubmission,
  LeadershipDimensionKey,
  SimulationAssignment,
} from '../types/simulation';

export interface TeacherAnalyticsSummary {
  totalAssigned: number;
  activeCount: number;
  completedCount: number;
  pendingEvaluationCount: number;
  participationRate: number;
  averageOverallScore: number;
  averageStabilityIndex: number;
  decisionOptionDistribution: {
    stageLabel: string;
    optionA: number;
    optionB: number;
    optionC: number;
  }[];
  performanceTrend: {
    label: string;
    studentName: string;
    overallScore: number;
    stabilityIndex: number;
  }[];
  skillDimensionAverages: {
    key: LeadershipDimensionKey;
    label: string;
    averageScore: number;
  }[];
  teamComparisons: {
    teamName: string;
    memberCount: number;
    avgScore: number;
    avgStability: number;
    completionRate: number;
  }[];
}

const DIMENSION_LABELS: Record<LeadershipDimensionKey, string> = {
  strategicThinking: 'Strategic Thinking',
  ethicalDecisionMaking: 'Ethical Decision-Making',
  riskManagement: 'Risk Management',
  stakeholderAwareness: 'Stakeholder Awareness',
  longTermVision: 'Long-Term Vision',
};

export function computeTeacherAnalytics(
  assignments: SimulationAssignment[],
  submissions: AssignmentSubmission[]
): TeacherAnalyticsSummary {
  const totalAssigned = Math.max(
    submissions.length,
    assignments.reduce((acc, a) => acc + a.assigneeIds.length, 0)
  );
  const activeCount = submissions.filter((s) => s.status === 'in_progress').length;
  const completedSubs = submissions.filter((s) => s.status === 'completed');
  const completedCount = completedSubs.length;
  const pendingEvaluationCount = completedSubs.filter(
    (s) => typeof s.teacherGrade !== 'number'
  ).length;

  const engagedCount = submissions.filter((s) => s.status !== 'assigned').length;
  const participationRate =
    totalAssigned > 0 ? Math.round((engagedCount / totalAssigned) * 100) : 0;

  const scoredSubs = submissions.filter((s) => s.overallScore > 0);
  const averageOverallScore =
    scoredSubs.length > 0
      ? Math.round(
          scoredSubs.reduce((acc, s) => acc + s.overallScore, 0) / scoredSubs.length
        )
      : 0;

  const averageStabilityIndex =
    submissions.length > 0
      ? Math.round(
          submissions.reduce((acc, s) => acc + s.stabilityIndex, 0) / submissions.length
        )
      : 0;

  const stageCounts: Record<1 | 2 | 3, { A: number; B: number; C: number }> = {
    1: { A: 0, B: 0, C: 0 },
    2: { A: 0, B: 0, C: 0 },
    3: { A: 0, B: 0, C: 0 },
  };

  for (const sub of submissions) {
    for (const dec of sub.decisionsSummary) {
      if (stageCounts[dec.stage]) {
        stageCounts[dec.stage][dec.optionCode] += 1;
      }
    }
  }

  const decisionOptionDistribution = ([1, 2, 3] as const).map((st) => ({
    stageLabel: `Stage ${st}`,
    optionA: stageCounts[st].A,
    optionB: stageCounts[st].B,
    optionC: stageCounts[st].C,
  }));

  const performanceTrend = submissions
    .slice()
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
    .map((s, idx) => ({
      label: `#${idx + 1} ${s.studentName.split(' ')[0]}`,
      studentName: s.studentName,
      overallScore: s.overallScore,
      stabilityIndex: s.stabilityIndex,
    }));

  const dimensionTotals: Record<LeadershipDimensionKey, { sum: number; count: number }> = {
    strategicThinking: { sum: 0, count: 0 },
    ethicalDecisionMaking: { sum: 0, count: 0 },
    riskManagement: { sum: 0, count: 0 },
    stakeholderAwareness: { sum: 0, count: 0 },
    longTermVision: { sum: 0, count: 0 },
  };

  for (const sub of submissions) {
    if (sub.assessment?.dimensions) {
      for (const dim of sub.assessment.dimensions) {
        if (dimensionTotals[dim.key]) {
          dimensionTotals[dim.key].sum += dim.score;
          dimensionTotals[dim.key].count += 1;
        }
      }
    }
  }

  const skillDimensionAverages = (Object.keys(dimensionTotals) as LeadershipDimensionKey[]).map(
    (key) => ({
      key,
      label: DIMENSION_LABELS[key],
      averageScore:
        dimensionTotals[key].count > 0
          ? Math.round(dimensionTotals[key].sum / dimensionTotals[key].count)
          : 0,
    })
  );

  const teamMap = new Map<
    string,
    { scores: number[]; stabilities: number[]; completed: number; total: number }
  >();
  for (const sub of submissions) {
    const team = sub.teamName || 'Individual';
    const entry = teamMap.get(team) ?? {
      scores: [],
      stabilities: [],
      completed: 0,
      total: 0,
    };
    entry.total += 1;
    if (sub.overallScore > 0) entry.scores.push(sub.overallScore);
    entry.stabilities.push(sub.stabilityIndex);
    if (sub.status === 'completed') entry.completed += 1;
    teamMap.set(team, entry);
  }

  const teamComparisons = Array.from(teamMap.entries()).map(([teamName, data]) => ({
    teamName,
    memberCount: data.total,
    avgScore:
      data.scores.length > 0
        ? Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length)
        : 0,
    avgStability:
      data.stabilities.length > 0
        ? Math.round(data.stabilities.reduce((a, b) => a + b, 0) / data.stabilities.length)
        : 0,
    completionRate:
      data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0,
  }));

  return {
    totalAssigned,
    activeCount,
    completedCount,
    pendingEvaluationCount,
    participationRate,
    averageOverallScore,
    averageStabilityIndex,
    decisionOptionDistribution,
    performanceTrend,
    skillDimensionAverages,
    teamComparisons,
  };
}

import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Lock,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TeacherAnalyticsSummary } from '../engine/analyticsEngine';
import {
  createTeacherAssignment,
  evaluateStudentSubmission,
  fetchScenarios,
  fetchTeacherOverview,
  fetchTeacherRoster,
  requestStudentAICoaching,
} from '../services/ecosystemService';
import {
  AssignmentSubmission,
  AuthUser,
  CustomScenario,
  ScenarioDifficulty,
  SimulationAssignment,
} from '../types/simulation';

interface TeacherCommandCenterProps {
  currentUser: AuthUser | null;
  onRequestAuth: () => void;
}

export const TeacherCommandCenter: React.FC<TeacherCommandCenterProps> = ({
  currentUser,
  onRequestAuth,
}) => {
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'assignments' | 'submissions' | 'analytics'
  >('dashboard');
  const [assignments, setAssignments] = useState<SimulationAssignment[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [analytics, setAnalytics] = useState<TeacherAnalyticsSummary | null>(null);
  const [scenarios, setScenarios] = useState<CustomScenario[]>([]);
  const [students, setStudents] = useState<AuthUser[]>([]);
  const [teams, setTeams] = useState<string[]>([]);

  // Assignment form state
  const [assignTitle, setAssignTitle] = useState('');
  const [assignScenarioId, setAssignScenarioId] = useState('bharatnext-retail');
  const [targetType, setTargetType] = useState<'student' | 'team'>('student');
  const [selectedTargets, setSelectedTargets] = useState<string[]>([]);
  const [difficulty, setDifficulty] = useState<ScenarioDifficulty>('standard');
  const [deadline, setDeadline] = useState(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [instructions, setInstructions] = useState(
    'Complete all 3 strategic stages and negotiate at least one stakeholder compact in DealMaster.'
  );

  // Submission evaluation state
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [gradeInput, setGradeInput] = useState(82);
  const [noteInput, setNoteInput] = useState('');
  const [aiCoaching, setAiCoaching] = useState<{
    headline: string;
    strengthsSummary: string;
    coachingFocus: string;
    recommendedGradeBand: string;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const isAuthorized =
    currentUser?.role === 'teacher' || currentUser?.role === 'admin';

  const loadData = async () => {
    if (!isAuthorized) return;
    const [overview, roster, scList] = await Promise.all([
      fetchTeacherOverview(),
      fetchTeacherRoster(),
      fetchScenarios(),
    ]);
    if (overview.ok) {
      setAssignments(overview.assignments);
      setSubmissions(overview.submissions);
      setAnalytics(overview.analytics ?? null);
      if (!selectedSubId && overview.submissions.length > 0) {
        setSelectedSubId(overview.submissions[0].id);
      }
    } else if (overview.error) {
      setErrorMessage(overview.error);
    }
    if (roster.ok) {
      setStudents(roster.students);
      setTeams(roster.teams);
      if (selectedTargets.length === 0 && roster.students.length > 0) {
        setSelectedTargets([roster.students[0].id]);
      }
    }
    setScenarios(scList);
  };

  useEffect(() => {
    loadData();
  }, [currentUser?.id, currentUser?.role]);

  if (!isAuthorized) {
    return (
      <div className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-8 text-center space-y-4">
        <Lock className="w-9 h-9 text-blue-400 mx-auto" />
        <div className="space-y-1.5 max-w-lg mx-auto">
          <h1 className="text-xl font-semibold text-white">
            Teacher Command Center — Educator Access Enforced
          </h1>
          <p className="text-sm text-slate-300">
            Educator analytics, cohort assignment management, and student evaluations require a backend-verified Teacher or Administrator session.
          </p>
        </div>
        <button
          type="button"
          onClick={onRequestAuth}
          className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white"
        >
          Sign In as Educator or Administrator
        </button>
      </div>
    );
  }

  const selectedSub =
    submissions.find((s) => s.id === selectedSubId) ?? submissions[0] ?? null;

  const handleToggleTarget = (id: string) => {
    setSelectedTargets((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    setLoading(true);
    const res = await createTeacherAssignment({
      title: assignTitle.trim(),
      scenarioId: assignScenarioId,
      targetType,
      assigneeIds: selectedTargets,
      difficulty,
      deadline: new Date(deadline).toISOString(),
      instructions,
    });
    setLoading(false);
    if (!res.ok) {
      setErrorMessage(res.error || 'Could not create assignment.');
      return;
    }
    setAssignTitle('');
    setStatusMessage(`Assignment "${res.assignment?.title}" dispatched.`);
    await loadData();
  };

  const handleSaveEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSub) return;
    setErrorMessage('');
    setLoading(true);
    const res = await evaluateStudentSubmission({
      submissionId: selectedSub.id,
      teacherGrade: gradeInput,
      teacherEvaluationNote: noteInput,
    });
    setLoading(false);
    if (!res.ok) {
      setErrorMessage(res.error || 'Failed to save grade.');
      return;
    }
    setStatusMessage(`Saved educator evaluation (${gradeInput}/100) for ${selectedSub.studentName}.`);
    await loadData();
  };

  const handleRequestAICoaching = async () => {
    if (!selectedSub) return;
    setErrorMessage('');
    setLoading(true);
    const res = await requestStudentAICoaching(selectedSub.id);
    setLoading(false);
    if (!res.ok || !res.coaching) {
      setErrorMessage(res.error || 'AI coaching unavailable.');
      return;
    }
    setAiCoaching(res.coaching);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-slate-400">
            Teacher Command Center · Signed in as {currentUser?.name} ({currentUser?.role})
          </div>
          <h1 className="text-2xl font-semibold text-white">
            Educator Management & Cohort Analytics
          </h1>
          <p className="text-sm text-slate-300 max-w-3xl">
            Assign crisis simulations to students or teams, monitor real-time 72-hour progress, review decisions and DealMaster deals, and evaluate cohort performance.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          {(
            [
              ['dashboard', 'Overview'],
              ['assignments', 'Assignments'],
              ['submissions', 'Submissions & Grading'],
              ['analytics', 'Analytics Charts'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border whitespace-nowrap ${
                activeTab === id
                  ? 'bg-blue-600 border-blue-500 text-white'
                  : 'bg-[#111B30] border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {statusMessage && (
        <div className="p-3.5 rounded-lg bg-teal-950/30 border border-teal-500/30 text-xs text-teal-200">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="p-3.5 rounded-lg bg-red-950/30 border border-red-500/30 text-xs text-red-300">
          {errorMessage}
        </div>
      )}

      {/* TAB 1: DASHBOARD */}
      {activeTab === 'dashboard' && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            {[
              ['Total Assigned', analytics.totalAssigned],
              ['Active Simulations', analytics.activeCount],
              ['Completed', analytics.completedCount],
              ['Participation', `${analytics.participationRate}%`],
              ['Avg Score', `${analytics.averageOverallScore}/100`],
              ['Pending Reviews', analytics.pendingEvaluationCount],
            ].map(([label, val]) => (
              <div
                key={String(label)}
                className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-4 space-y-1"
              >
                <div className="text-xs text-slate-400">{label}</div>
                <div className="text-2xl font-mono tabular-nums font-bold text-white">
                  {val}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">Recent Student Activity</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('submissions')}
                  className="text-xs text-blue-400 hover:text-blue-300"
                >
                  Open Submissions
                </button>
              </div>
              <div className="space-y-2.5">
                {submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-3.5 rounded-lg bg-[#111B30] border border-slate-800 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">
                        {sub.studentName} ·{' '}
                        <span className="text-slate-400 font-normal">
                          {sub.teamName || 'Individual'}
                        </span>
                      </div>
                      <div className="text-slate-400 truncate">
                        {sub.assignmentTitle} · Hr {sub.hoursElapsed}/72
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono tabular-nums font-semibold text-blue-300">
                        {sub.overallScore > 0 ? `${sub.overallScore}/100` : sub.status}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Stability {sub.stabilityIndex}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">Team Comparisons</h2>
                <Users className="w-4 h-4 text-slate-400" />
              </div>
              <div className="space-y-2.5">
                {analytics.teamComparisons.map((team) => (
                  <div
                    key={team.teamName}
                    className="p-3.5 rounded-lg bg-[#111B30] border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">{team.teamName}</div>
                      <div className="text-slate-400">
                        {team.memberCount} Member(s) · {team.completionRate}% Completed
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-teal-300 font-semibold">
                        Avg Score {team.avgScore}
                      </div>
                      <div className="text-slate-400">Stability {team.avgStability}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ASSIGNMENTS */}
      {activeTab === 'assignments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateAssignment}
            className="lg:col-span-5 rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-4 text-xs"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ClipboardList className="w-4 h-4 text-blue-400" />
              <span>Create Simulation Assignment</span>
            </div>

            <div>
              <label className="block text-slate-400 mb-1" htmlFor="assign-title">
                Assignment Title
              </label>
              <input
                id="assign-title"
                type="text"
                required
                value={assignTitle}
                onChange={(e) => setAssignTitle(e.target.value)}
                placeholder="e.g., Week 6 Clinical AI Crisis Audit"
                className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1" htmlFor="assign-scen">
                Scenario from Library
              </label>
              <select
                id="assign-scen"
                value={assignScenarioId}
                onChange={(e) => setAssignScenarioId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
              >
                {scenarios.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.title} ({sc.industry})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1" htmlFor="assign-type">
                  Assign To
                </label>
                <select
                  id="assign-type"
                  value={targetType}
                  onChange={(e) => {
                    const next = e.target.value as 'student' | 'team';
                    setTargetType(next);
                    setSelectedTargets(
                      next === 'team'
                        ? teams.slice(0, 1)
                        : students.slice(0, 1).map((s) => s.id)
                    );
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
                >
                  <option value="student">Individual Students</option>
                  <option value="team">Student Teams</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1" htmlFor="assign-diff">
                  Difficulty
                </label>
                <select
                  id="assign-diff"
                  value={difficulty}
                  onChange={(e) =>
                    setDifficulty(e.target.value as ScenarioDifficulty)
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
                >
                  <option value="standard">Standard</option>
                  <option value="elevated">Elevated</option>
                  <option value="executive">Executive</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-slate-400">
                Select {targetType === 'team' ? 'Teams' : 'Students'}
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto p-2.5 rounded-lg bg-[#060B18] border border-slate-800">
                {targetType === 'student'
                  ? students.map((st) => (
                      <label key={st.id} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedTargets.includes(st.id)}
                          onChange={() => handleToggleTarget(st.id)}
                        />
                        <span className="text-slate-200">
                          {st.name} ({st.teamName || 'Individual'})
                        </span>
                      </label>
                    ))
                  : teams.map((team) => (
                      <label key={team} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedTargets.includes(team)}
                          onChange={() => handleToggleTarget(team)}
                        />
                        <span className="text-slate-200">{team}</span>
                      </label>
                    ))}
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1" htmlFor="assign-deadline">
                Submission Deadline
              </label>
              <input
                id="assign-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1" htmlFor="assign-inst">
                Instructions
              </label>
              <textarea
                id="assign-inst"
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
              />
            </div>

            <button
              type="submit"
              disabled={loading || selectedTargets.length === 0}
              className="w-full px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{loading ? 'Dispatching...' : 'Dispatch Assignment'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-4">
            <h2 className="text-base font-semibold text-white">
              Active & Published Assignments ({assignments.length})
            </h2>
            <div className="space-y-3">
              {assignments.map((a) => (
                <div
                  key={a.id}
                  className="p-4 rounded-lg bg-[#111B30] border border-slate-800 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-white">{a.title}</span>
                    <span className="font-mono text-slate-400">
                      Due {new Date(a.deadline).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="text-blue-300">{a.scenarioTitle}</div>
                  <div className="text-slate-400">
                    Assigned to ({a.targetType}): {a.assigneeNames.join(', ')} · Difficulty:{' '}
                    <span className="capitalize">{a.difficulty}</span>
                  </div>
                  <p className="text-slate-300">{a.instructions}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SUBMISSIONS & GRADING */}
      {activeTab === 'submissions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-3">
            <h2 className="text-base font-semibold text-white">
              Student Submissions ({submissions.length})
            </h2>
            <div className="space-y-2.5">
              {submissions.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    setSelectedSubId(sub.id);
                    setGradeInput(sub.teacherGrade ?? (sub.overallScore || 78));
                    setNoteInput(sub.teacherEvaluationNote ?? '');
                    setAiCoaching(null);
                  }}
                  className={`w-full p-3.5 rounded-lg border text-left text-xs transition-colors ${
                    selectedSub?.id === sub.id
                      ? 'bg-blue-950/30 border-blue-500/50'
                      : 'bg-[#111B30] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{sub.studentName}</span>
                    <span className="capitalize text-blue-300">{sub.status}</span>
                  </div>
                  <div className="text-slate-400 truncate mt-0.5">{sub.assignmentTitle}</div>
                  <div className="flex items-center justify-between mt-1.5 font-mono tabular-nums text-[11px] text-slate-300">
                    <span>
                      Hr {sub.hoursElapsed}/72 · Stability {sub.stabilityIndex}
                    </span>
                    <span>
                      {typeof sub.teacherGrade === 'number'
                        ? `Graded ${sub.teacherGrade}/100`
                        : `Auto ${sub.overallScore}/100`}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-5">
            {selectedSub ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div>
                    <div className="text-xs text-slate-400">
                      {selectedSub.assignmentTitle} · {selectedSub.scenarioTitle}
                    </div>
                    <h2 className="text-lg font-semibold text-white">
                      {selectedSub.studentName}{' '}
                      <span className="text-sm font-normal text-slate-400">
                        ({selectedSub.teamName || 'Individual'})
                      </span>
                    </h2>
                  </div>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleRequestAICoaching}
                    className="px-3.5 py-2 rounded-lg bg-[#111B30] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-blue-300 flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{loading ? 'Analysing...' : 'AI Coaching Brief'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-[#111B30] border border-slate-800">
                    <div className="text-slate-400">Stability Index</div>
                    <div className="text-lg font-mono font-semibold text-white">
                      {selectedSub.stabilityIndex}/100
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#111B30] border border-slate-800">
                    <div className="text-slate-400">Leadership Score</div>
                    <div className="text-lg font-mono font-semibold text-teal-300">
                      {selectedSub.overallScore}/100
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#111B30] border border-slate-800">
                    <div className="text-slate-400">DealMaster Deals</div>
                    <div className="text-lg font-mono font-semibold text-white">
                      {selectedSub.negotiationCount}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="font-semibold text-slate-200">Recorded Decisions</div>
                  {selectedSub.decisionsSummary.length === 0 ? (
                    <p className="text-slate-400">No stage decisions submitted yet.</p>
                  ) : (
                    selectedSub.decisionsSummary.map((d) => (
                      <div
                        key={`${d.stage}-${d.optionCode}`}
                        className="p-2.5 rounded bg-[#0A1020] border border-slate-800 flex items-center justify-between"
                      >
                        <span className="text-slate-200">
                          Stage {d.stage} · Option {d.optionCode}: {d.title}
                        </span>
                        <span className="font-mono text-slate-400">Hr {d.hour}</span>
                      </div>
                    ))
                  )}
                </div>

                {aiCoaching && (
                  <div className="p-4 rounded-lg bg-[#111B30] border border-blue-500/30 space-y-1.5 text-xs">
                    <div className="font-semibold text-blue-300">{aiCoaching.headline}</div>
                    <p className="text-slate-200">{aiCoaching.strengthsSummary}</p>
                    <p className="text-slate-300">
                      <span className="text-slate-400">Coaching Focus: </span>
                      {aiCoaching.coachingFocus}
                    </p>
                    <div className="text-teal-300">
                      Recommended Grade Band: {aiCoaching.recommendedGradeBand}
                    </div>
                  </div>
                )}

                <form
                  onSubmit={handleSaveEvaluation}
                  className="pt-3 border-t border-slate-800 space-y-3 text-xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-slate-400 mb-1" htmlFor="eval-grade">
                        Faculty Grade (0–100)
                      </label>
                      <input
                        id="eval-grade"
                        type="number"
                        min={0}
                        max={100}
                        value={gradeInput}
                        onChange={(e) => setGradeInput(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-slate-400 mb-1" htmlFor="eval-note">
                        Educator Feedback Commentary
                      </label>
                      <input
                        id="eval-note"
                        type="text"
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder="Evaluate trade-off discipline, ethics, and negotiation leverage..."
                        className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-medium flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Save Educator Evaluation</span>
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <p className="text-xs text-slate-400">Select a student submission to inspect.</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: ANALYTICS CHARTS */}
      {activeTab === 'analytics' && analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-400" />
              <h2 className="text-base font-semibold text-white">
                Decision Option Distribution (Stages 1–3)
              </h2>
            </div>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.decisionOptionDistribution}>
                  <CartesianGrid stroke="#1E293B" strokeDasharray="3 3" />
                  <XAxis dataKey="stageLabel" stroke="#94A3B8" fontSize={12} />
                  <YAxis stroke="#94A3B8" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A1120',
                      borderColor: '#334155',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="optionA" name="Option A (Rapid)" fill="#EF4444" />
                  <Bar dataKey="optionB" name="Option B (Balanced)" fill="#3B82F6" />
                  <Bar dataKey="optionC" name="Option C (Cautious)" fill="#14B8A6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-3">
            <h2 className="text-base font-semibold text-white">
              Student Performance & Stability Trend
            </h2>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.performanceTrend}>
                  <CartesianGrid stroke="#1E293B" strokeDasharray="3 3" />
                  <XAxis dataKey="label" stroke="#94A3B8" fontSize={12} />
                  <YAxis stroke="#94A3B8" fontSize={12} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A1120',
                      borderColor: '#334155',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="overallScore"
                    name="Leadership Score"
                    stroke="#3B82F6"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="stabilityIndex"
                    name="Company Stability"
                    stroke="#14B8A6"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-2 rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-3">
            <h2 className="text-base font-semibold text-white">
              Cohort Leadership Skill Development Radar
            </h2>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={analytics.skillDimensionAverages}>
                  <PolarGrid stroke="#1E293B" />
                  <PolarAngleAxis dataKey="label" stroke="#CBD5E1" fontSize={12} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#64748B" fontSize={11} />
                  <Radar
                    name="Cohort Avg"
                    dataKey="averageScore"
                    stroke="#3B82F6"
                    fill="#3B82F6"
                    fillOpacity={0.28}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A1120',
                      borderColor: '#334155',
                      fontSize: '12px',
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

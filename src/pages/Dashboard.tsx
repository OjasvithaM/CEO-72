import React from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Minus,
  ShieldAlert,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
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
import { KPI_META } from '../data/scenario';
import { KPI_KEYS } from '../engine/consequenceEngine';
import { getSessionStageMetadata } from '../engine/simulationEngine';
import {
  SimulationAssignment,
  SimulationSession,
  StakeholderId,
} from '../types/simulation';
import { NavSectionId } from '../components/layout/AppShell';

interface DashboardProps {
  session: SimulationSession;
  studentAssignments?: SimulationAssignment[];
  onStartAssignment?: (assignment: SimulationAssignment) => void;
  onNavigate: (nav: NavSectionId) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  session,
  studentAssignments = [],
  onStartAssignment,
  onNavigate,
}) => {
  const { company, stakeholders, history } = session;
  const activeCrises = history.events.filter((e) => !e.isResolved);

  const radarData = KPI_KEYS.map((key) => ({
    metric: KPI_META[key].shortLabel,
    score: company.kpis.values[key],
    baseline: 55,
  }));

  const getKpiStatus = (value: number) => {
    if (value >= 65) return { label: 'Nominal', color: 'text-teal-400', bar: 'bg-teal-500' };
    if (value >= 48) return { label: 'Watch', color: 'text-amber-400', bar: 'bg-amber-500' };
    return { label: 'Critical', color: 'text-red-400', bar: 'bg-red-500' };
  };

  // Hackathon 8-step interactive readiness checklist grounded in real session state
  const demoProgressSteps = [
    { label: `Enter ${company.companyName}`, done: true, nav: 'overview' as NavSectionId },
    {
      label: 'Consult Stakeholders',
      done: history.boardroomLogs.some((m) => m.sender === 'ceo'),
      nav: 'boardroom' as NavSectionId,
    },
    {
      label: 'Make Strategic Decision',
      done: history.decisions.length >= 1,
      nav: 'decisions' as NavSectionId,
    },
    {
      label: 'Inspect Butterfly Chain',
      done: history.butterflyChains.length >= 1,
      nav: 'butterfly' as NavSectionId,
    },
    {
      label: 'DealMaster Negotiation',
      done: (session.negotiationOutcomes ?? []).length >= 1,
      nav: 'dealmaster' as NavSectionId,
    },
    {
      label: 'Leadership Passport',
      done: history.decisions.length >= 1,
      nav: 'passport' as NavSectionId,
    },
  ];

  return (
    <div className="space-y-6">
      {studentAssignments.length > 0 && onStartAssignment && (
        <section className="rounded-xl bg-[#0D1526] border border-blue-500/30 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-0.5 text-xs">
            <div className="text-blue-300 font-semibold">
              Assigned Simulation Mandate ({studentAssignments[0].teacherName})
            </div>
            <div className="text-sm font-semibold text-white">
              {studentAssignments[0].title}
            </div>
            <div className="text-slate-400">
              {studentAssignments[0].scenarioTitle} · Due{' '}
              {new Date(studentAssignments[0].deadline).toLocaleDateString()}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onStartAssignment(studentAssignments[0])}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white whitespace-nowrap shrink-0"
          >
            {session.assignmentId === studentAssignments[0].id
              ? 'Active Assignment Running'
              : 'Launch Assigned Simulation'}
          </button>
        </section>
      )}

      {/* Primary Executive Command Hero */}
      <section className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>{company.industry}</span>
              <span aria-hidden="true">·</span>
              <span>{company.headquarters}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{company.revenueScale}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {company.storesCount} Stores / {company.employeesCount.toLocaleString()} Staff
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Executive Command Overview
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {company.crisisSummary}
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 shrink-0">
            <div className="px-4 py-3 rounded-lg bg-[#111B30] border border-slate-800 min-w-[140px]">
              <div className="text-xs text-slate-400">Business Stability</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-semibold font-mono tabular-nums text-white">
                  {company.stabilityIndex}
                </span>
                <span className="text-xs font-mono text-slate-400">/100</span>
              </div>
            </div>

            {session.pendingDecisionStage ? (
              <button
                type="button"
                onClick={() => onNavigate('decisions')}
                className="px-5 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-400"
              >
                <span>Decide Stage {session.pendingDecisionStage}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('passport')}
                className="px-5 py-3 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <span>View Leadership Passport</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Guided Simulation Milestones */}
        <div className="mt-6 pt-5 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {demoProgressSteps.map((step, idx) => (
            <button
              key={step.label}
              type="button"
              onClick={() => onNavigate(step.nav)}
              className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                step.done
                  ? 'bg-teal-950/30 border-teal-500/30 text-teal-200 hover:border-teal-400/50'
                  : 'bg-[#111B30] border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="font-mono tabular-nums text-[11px] text-slate-400">
                0{idx + 1}. {step.done ? 'Completed' : 'Next'}
              </div>
              <div className="font-medium truncate mt-0.5">{step.label}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Five Core KPI Cards */}
      <section aria-label="Five business key performance indicators">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
          {KPI_KEYS.map((key) => {
            const val = company.kpis.values[key];
            const prev = company.kpis.previous[key];
            const delta = val - prev;
            const status = getKpiStatus(val);

            return (
              <div
                key={key}
                className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-4 flex flex-col justify-between space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-slate-400">
                      {KPI_META[key].label}
                    </div>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="text-2xl font-semibold font-mono tabular-nums text-white">
                        {val}
                      </span>
                      <span className="text-xs font-mono text-slate-500">/100</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className={`text-xs font-medium ${status.color}`}>
                      {status.label}
                    </div>
                    <div className="mt-1 inline-flex items-center gap-0.5 font-mono tabular-nums text-xs text-slate-300">
                      {delta > 0 ? (
                        <>
                          <ArrowUpRight className="w-3.5 h-3.5 text-teal-400" />
                          <span className="text-teal-400">+{delta}</span>
                        </>
                      ) : delta < 0 ? (
                        <>
                          <ArrowDownRight className="w-3.5 h-3.5 text-red-400" />
                          <span className="text-red-400">{delta}</span>
                        </>
                      ) : (
                        <>
                          <Minus className="w-3 h-3 text-slate-500" />
                          <span className="text-slate-500">0</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full ${status.bar} transition-all duration-300`}
                      style={{ width: `${val}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-400 leading-snug line-clamp-2">
                    {company.kpis.explanations[key]}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Radar + Trend Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">Business Health Radar</h2>
              <p className="text-xs text-slate-400">
                Current 5-axis balance vs 55-point stability benchmark
              </p>
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="72%">
                <PolarGrid stroke="#1E293B" />
                <PolarAngleAxis
                  dataKey="metric"
                  tick={{ fill: '#CBD5E1', fontSize: 12 }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 100]}
                  tick={{ fill: '#64748B', fontSize: 10 }}
                />
                <Radar
                  name="Target Baseline"
                  dataKey="baseline"
                  stroke="#475569"
                  fill="#475569"
                  fillOpacity={0.12}
                  strokeDasharray="4 4"
                />
                <Radar
                  name="Current Health"
                  dataKey="score"
                  stroke="#3B82F6"
                  fill="#3B82F6"
                  fillOpacity={0.28}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Performance Trajectory (72h Window)
              </h2>
              <p className="text-xs text-slate-400">
                Real-time movement of Stability, Financial Health, Employee Trust, and Operations
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-400 whitespace-nowrap">
              {company.kpiHistory.length} snapshot(s)
            </span>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={company.kpiHistory} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="stabilityFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="stabilityIndex"
                  name="Stability Index"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  fill="url(#stabilityFill)"
                />
                <Area
                  type="monotone"
                  dataKey="financialHealth"
                  name="Financial Health"
                  stroke="#14B8A6"
                  strokeWidth={1.75}
                  fill="none"
                />
                <Area
                  type="monotone"
                  dataKey="employeeTrust"
                  name="Employee Trust"
                  stroke="#F59E0B"
                  strokeWidth={1.75}
                  fill="none"
                />
                <Area
                  type="monotone"
                  dataKey="operationalEfficiency"
                  name="Operations"
                  stroke="#A855F7"
                  strokeWidth={1.5}
                  fill="none"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Bottom Row: Stakeholder Concerns, Crisis Timeline & Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Stakeholder Concern Overview */}
        <div className="lg:col-span-5 rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Stakeholder Alignment</h2>
            <button
              type="button"
              onClick={() => onNavigate('boardroom')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              Open Boardroom
            </button>
          </div>
          <div className="divide-y divide-slate-800/80">
            {(Object.keys(stakeholders) as StakeholderId[]).map((id) => {
              const s = stakeholders[id];
              const stanceColor =
                s.stance === 'supportive'
                  ? 'text-teal-400'
                  : s.stance === 'cautious'
                  ? 'text-amber-400'
                  : 'text-red-400';

              return (
                <div key={id} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                  <img
                    src={s.avatarUrl}
                    alt={s.name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-lg object-cover border border-slate-700 shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-white truncate">
                        {s.role}
                      </span>
                      <span className="font-mono tabular-nums text-xs text-slate-300 shrink-0">
                        {s.trustLevel}/100
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span>{s.name}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`capitalize ${stanceColor}`}>{s.stance}</span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-1">{s.mainConcern}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Crisis Stage Progress & Active Alerts */}
        <div className="lg:col-span-4 rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">72-Hour Crisis Timeline</h2>
            <button
              type="button"
              onClick={() => onNavigate('crisis')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              Crisis Room
            </button>
          </div>
          <div className="space-y-3">
            {([1, 2, 3] as const).map((st) => {
              const meta = getSessionStageMetadata(session, st);
              const isCurrent = company.stage === st && company.status === 'active';
              const isDone =
                company.status === 'completed' ||
                history.decisions.some((d) => d.stage === st);

              return (
                <div
                  key={st}
                  className={`p-3 rounded-lg border ${
                    isCurrent
                      ? 'bg-blue-950/25 border-blue-500/40'
                      : isDone
                      ? 'bg-[#111B30] border-slate-800'
                      : 'bg-[#0A1020] border-slate-800/50 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-400">{meta.hourWindow}</span>
                    <span
                      className={
                        isDone
                          ? 'text-teal-400 font-medium'
                          : isCurrent
                          ? 'text-blue-400 font-medium'
                          : 'text-slate-500'
                      }
                    >
                      {isDone ? 'Completed' : isCurrent ? 'Active Stage' : 'Upcoming'}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-medium text-white">{meta.title}</div>
                  <p className="mt-0.5 text-xs text-slate-400">{meta.objective}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Decision Activity & Active Escalations */}
        <div className="lg:col-span-3 rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-4">
          <h2 className="text-base font-semibold text-white">Decision & Event Log</h2>

          {activeCrises.length > 0 && (
            <div className="p-3 rounded-lg bg-red-950/30 border border-red-500/30 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-red-300">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{activeCrises.length} Active Escalation(s)</span>
              </div>
              <p className="text-xs text-red-200/80">{activeCrises[0].title}</p>
              <button
                type="button"
                onClick={() => onNavigate('crisis')}
                className="text-xs font-medium text-red-300 underline hover:text-red-200"
              >
                Resolve in Crisis Room
              </button>
            </div>
          )}

          {history.decisions.length === 0 ? (
            <div className="py-6 text-center space-y-3">
              <p className="text-xs text-slate-400">
                No strategic decisions confirmed yet. Stage 1 directive is awaiting your command.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('decisions')}
                className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white"
              >
                Review Stage 1 Options
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {history.decisions.map((d) => (
                <div
                  key={d.decisionId}
                  className="p-3 rounded-lg bg-[#111B30] border border-slate-800/80 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Stage {d.stage}</span>
                    <span className="font-mono tabular-nums">Hour {d.hourMade}</span>
                  </div>
                  <div className="text-sm font-medium text-white">{d.option.title}</div>
                  <p className="text-xs text-slate-400 line-clamp-2">{d.outcomeSummary}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

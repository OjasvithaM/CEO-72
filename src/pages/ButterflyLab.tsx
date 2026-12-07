import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  GitBranch,
  Layers,
  Scale,
} from 'lucide-react';
import {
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
  CartesianGrid,
  Legend,
} from 'recharts';
import { KPI_META } from '../data/scenario';
import { runCounterfactualReplay } from '../engine/replayEngine';
import { getSessionDecisionOptions } from '../engine/simulationEngine';
import { SimulationSession, SimulationStage } from '../types/simulation';
import { NavSectionId } from '../components/layout/AppShell';

interface ButterflyLabProps {
  session: SimulationSession;
  onNavigate: (nav: NavSectionId) => void;
}

export const ButterflyLab: React.FC<ButterflyLabProps> = ({ session, onNavigate }) => {
  const [activeTab, setActiveTab] = useState<'butterfly' | 'whatif'>('butterfly');

  const availableStages: SimulationStage[] =
    session.history.decisions.length > 0
      ? session.history.decisions.map((d) => d.stage)
      : [1];

  const [compareStage, setCompareStage] = useState<SimulationStage>(availableStages[0]);
  const stageOptions = getSessionDecisionOptions(session, compareStage);
  const actualStageDecision = session.history.decisions.find(
    (d) => d.stage === compareStage
  );

  const defaultAltOption =
    stageOptions.find((o) => o.id !== actualStageDecision?.option.id) ?? stageOptions[0];

  const [alternativeOptionId, setAlternativeOptionId] = useState<string>(
    defaultAltOption.id
  );

  // Keep alternativeOptionId valid if stage changes
  const effectiveAltId = stageOptions.some((o) => o.id === alternativeOptionId)
    ? alternativeOptionId
    : defaultAltOption.id;

  const comparison = useMemo(
    () =>
      runCounterfactualReplay({
        actualSession: session,
        stageToCompare: compareStage,
        alternativeOptionId: effectiveAltId,
      }),
    [session, compareStage, effectiveAltId]
  );

  const radarCompareData = comparison
    ? comparison.metricDifferences.map((m) => ({
        metric: KPI_META[m.key].shortLabel,
        Actual: m.actual,
        Counterfactual: m.alternative,
      }))
    : [];

  const mergedTrendData = comparison
    ? comparison.actualTrend.map((pt, idx) => ({
        label: pt.label,
        actualStability: pt.stabilityIndex,
        counterfactualStability:
          comparison.alternativeTrend[idx]?.stabilityIndex ?? pt.stabilityIndex,
      }))
    : [];

  return (
    <div className="space-y-6">
      {/* Header & Mode Tabs */}
      <section className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-slate-400">
            Deterministic Consequence Engine · Counterfactual Simulation Sandbox
          </div>
          <h1 className="text-2xl font-semibold text-white">
            Butterfly Effect & What-If Decision Lab
          </h1>
          <p className="text-sm text-slate-300 max-w-3xl">
            Trace how each strategic decision cascades into KPI movements, stakeholder trust shifts, and adaptive crises—then simulate alternative counterfactual timelines without altering your active session.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#060B18] border border-slate-800 rounded-lg max-w-full">
          <button
            type="button"
            onClick={() => setActiveTab('butterfly')}
            className={`px-3 sm:px-4 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'butterfly'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>Butterfly Effect Chains</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('whatif')}
            className={`px-3 sm:px-4 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'whatif'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>What-If Decision Lab</span>
          </button>
        </div>
      </section>

      {activeTab === 'butterfly' ? (
        <section className="space-y-5">
          {session.history.butterflyChains.length === 0 ? (
            <div className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-10 text-center space-y-4">
              <GitBranch className="w-8 h-8 text-blue-400 mx-auto" />
              <div className="space-y-1.5 max-w-md mx-auto">
                <h2 className="text-base font-semibold text-white">
                  No Butterfly Effect Chains Recorded Yet
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Confirm your Stage 1 strategic decision in the Decision Centre to generate a live causal cascade from CEO Decision → Direct Consequences → Connected KPI Changes → Stakeholder Reactions → Triggered Crisis.
                </p>
              </div>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('decisions')}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white"
                >
                  Go to Decision Centre
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('whatif')}
                  className="px-4 py-2 rounded-lg bg-[#111B30] border border-slate-700 text-xs font-medium text-slate-200"
                >
                  Preview What-If Sandbox
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {session.history.butterflyChains.map((chain) => (
                <article
                  key={chain.id}
                  className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
                    <div>
                      <div className="text-xs font-mono text-blue-300">
                        Stage {chain.stage} · Hour {chain.hour} ·{' '}
                        {chain.sourceType === 'negotiation'
                          ? 'DealMaster Negotiation'
                          : `Option ${chain.optionCode}`}
                      </div>
                      <h2 className="text-lg font-semibold text-white">
                        {chain.decisionTitle}
                      </h2>
                    </div>
                    {chain.sourceType === 'negotiation' ? (
                      <button
                        type="button"
                        onClick={() => onNavigate('dealmaster')}
                        className="px-3.5 py-2 rounded-lg bg-[#111B30] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
                      >
                        <ArrowRight className="w-3.5 h-3.5 text-teal-400" />
                        <span>Open DealMaster Arena</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setCompareStage(chain.stage);
                          setActiveTab('whatif');
                        }}
                        className="px-3.5 py-2 rounded-lg bg-[#111B30] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
                      >
                        <Scale className="w-3.5 h-3.5 text-blue-400" />
                        <span>Compare What-If Alternative</span>
                      </button>
                    )}
                  </div>

                  {/* 5-Node Horizontal Causal Chain */}
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-stretch">
                    {/* Node 1: CEO Decision / DealMaster */}
                    <div className="p-4 rounded-lg bg-blue-950/25 border border-blue-500/35 flex flex-col justify-between space-y-2">
                      <div className="text-[11px] font-mono uppercase tracking-wide text-blue-300">
                        {chain.sourceType === 'negotiation'
                          ? '1. DealMaster Accord'
                          : '1. CEO Decision'}
                      </div>
                      <div className="text-sm font-semibold text-white">
                        {chain.decisionTitle}
                      </div>
                      <div className="text-xs text-slate-400">
                        Enacted at Hr {chain.hour}
                      </div>
                    </div>

                    {/* Node 2: Direct Consequences */}
                    <div className="p-4 rounded-lg bg-[#111B30] border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wide text-slate-400">
                        <span>2. Direct Actions</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-600 hidden md:block" />
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-3.5">
                        {chain.directConsequences.map((eff) => (
                          <li key={eff}>{eff}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Node 3: Connected KPI Changes */}
                    <div className="p-4 rounded-lg bg-[#111B30] border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wide text-slate-400">
                        <span>3. KPI Shifts</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-600 hidden md:block" />
                      </div>
                      <div className="space-y-1.5 text-xs font-mono tabular-nums">
                        {chain.kpiChanges.map((kc) => (
                          <div key={kc.key} className="flex items-center justify-between">
                            <span className="text-slate-300 font-sans">
                              {KPI_META[kc.key].shortLabel}
                            </span>
                            <span
                              className={
                                kc.delta > 0
                                  ? 'text-teal-400'
                                  : kc.delta < 0
                                  ? 'text-red-400'
                                  : 'text-slate-400'
                              }
                            >
                              {kc.delta > 0 ? `+${kc.delta}` : kc.delta} ({kc.newValue})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Node 4: Stakeholder Reactions */}
                    <div className="p-4 rounded-lg bg-[#111B30] border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wide text-slate-400">
                        <span>4. Stakeholders</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-600 hidden md:block" />
                      </div>
                      <div className="space-y-1.5 text-xs">
                        {chain.stakeholderReactions.map((sr) => (
                          <div key={sr.stakeholderId} className="flex items-center justify-between">
                            <span className="text-slate-300 truncate pr-2">
                              {sr.role.split(' ')[0]}
                            </span>
                            <span
                              className={`font-mono tabular-nums ${
                                sr.trustDelta >= 0 ? 'text-teal-400' : 'text-red-400'
                              }`}
                            >
                              {sr.trustDelta >= 0 ? `+${sr.trustDelta}` : sr.trustDelta} (
                              {sr.newTrust})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Node 5: Triggered Crisis */}
                    <div
                      className={`p-4 rounded-lg border space-y-2 ${
                        chain.triggeredCrisis
                          ? 'bg-red-950/25 border-red-500/35'
                          : 'bg-teal-950/20 border-teal-500/25'
                      }`}
                    >
                      <div className="text-[11px] font-mono uppercase tracking-wide text-slate-300">
                        5. Adaptive Event
                      </div>
                      {chain.triggeredCrisis ? (
                        <>
                          <div className="flex items-start gap-1.5 text-xs font-semibold text-red-300">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{chain.triggeredCrisis.title}</span>
                          </div>
                          <p className="text-xs text-slate-300 leading-snug">
                            {chain.triggeredCrisis.reason}
                          </p>
                        </>
                      ) : (
                        <>
                          <div className="text-xs font-semibold text-teal-300">
                            Thresholds Contained
                          </div>
                          <p className="text-xs text-slate-300">
                            No critical threshold breach triggered immediately after this directive.
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : (
        /* What-If Counterfactual Replay Lab */
        <section className="space-y-6">
          {/* Counterfactual Notice & Controls */}
          <div className="rounded-xl bg-[#0D1526] border border-amber-500/30 p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-amber-300">
                  Simulated Counterfactual Outcome (Isolated State Copy — Never Overwrites Actual Simulation)
                </div>
                <p className="text-xs text-slate-300">
                  {session.history.decisions.length > 0
                    ? 'Compare your actual recorded strategy against an alternative decision path.'
                    : 'No actual decision recorded yet—comparing baseline Stage 1 strategic alternatives in isolated replay mode.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="flex items-center gap-2">
                  <label htmlFor="whatif-stage-select" className="text-xs text-slate-400">
                    Stage:
                  </label>
                  <select
                    id="whatif-stage-select"
                    value={compareStage}
                    onChange={(e) => setCompareStage(Number(e.target.value) as SimulationStage)}
                    className="px-3 py-1.5 rounded-lg bg-[#060B18] border border-slate-700 text-xs text-white"
                  >
                    {availableStages.map((st) => (
                      <option key={st} value={st}>
                        Stage {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="whatif-alt-select" className="text-xs text-slate-400">
                    Alternative:
                  </label>
                  <select
                    id="whatif-alt-select"
                    value={effectiveAltId}
                    onChange={(e) => setAlternativeOptionId(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-[#060B18] border border-slate-700 text-xs text-white"
                  >
                    {stageOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.code}. {opt.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {comparison && (
            <>
              {/* Side-by-Side Strategy Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-xl bg-[#0D1526] border border-blue-500/35 p-5 space-y-2">
                  <div className="text-xs text-blue-300 font-medium">
                    {actualStageDecision ? 'Actual Strategy Chosen' : 'Baseline Reference'} · Stage{' '}
                    {comparison.stageCompared}
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 className="text-lg font-semibold text-white">
                      {comparison.actualOption.title}
                    </h2>
                    <span className="font-mono tabular-nums text-xl font-semibold text-white">
                      {comparison.actualStability}/100
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{comparison.actualOption.subtitle}</p>
                </div>

                <div className="rounded-xl bg-[#0D1526] border border-amber-500/35 p-5 space-y-2">
                  <div className="text-xs text-amber-300 font-medium">
                    Simulated Counterfactual Strategy · Stage {comparison.stageCompared}
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 className="text-lg font-semibold text-white">
                      {comparison.alternativeOption.title}
                    </h2>
                    <span className="font-mono tabular-nums text-xl font-semibold text-white">
                      {comparison.alternativeStability}/100
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {comparison.alternativeOption.subtitle}
                  </p>
                </div>
              </div>

              {/* Side-by-Side KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
                {comparison.metricDifferences.map((m) => (
                  <div
                    key={m.key}
                    className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-4 space-y-2"
                  >
                    <div className="text-xs text-slate-400">{m.label}</div>
                    <div className="flex items-baseline justify-between font-mono tabular-nums">
                      <div>
                        <span className="text-[11px] text-slate-400 block">Actual</span>
                        <span className="text-lg font-semibold text-white">{m.actual}</span>
                      </div>
                      <div className="text-center">
                        <span
                          className={`text-xs font-semibold ${
                            m.delta > 0
                              ? 'text-teal-400'
                              : m.delta < 0
                              ? 'text-red-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {m.delta > 0 ? `+${m.delta}` : m.delta}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] text-amber-300 block">Counterfactual</span>
                        <span className="text-lg font-semibold text-amber-200">
                          {m.alternative}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Comparative Radar + Performance Line Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-3">
                  <h3 className="text-base font-semibold text-white">
                    Comparative KPI Radar
                  </h3>
                  <div className="h-[270px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={radarCompareData} outerRadius="72%">
                        <PolarGrid stroke="#1E293B" />
                        <PolarAngleAxis dataKey="metric" tick={{ fill: '#CBD5E1', fontSize: 12 }} />
                        <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 10 }} />
                        <Radar
                          name="Actual Path"
                          dataKey="Actual"
                          stroke="#3B82F6"
                          fill="#3B82F6"
                          fillOpacity={0.25}
                        />
                        <Radar
                          name="Counterfactual"
                          dataKey="Counterfactual"
                          stroke="#F59E0B"
                          fill="#F59E0B"
                          fillOpacity={0.2}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0F172A',
                            borderColor: '#1E293B',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-3">
                  <h3 className="text-base font-semibold text-white">
                    Stability Trajectory Comparison
                  </h3>
                  <div className="h-[270px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={mergedTrendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                        <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 12 }} />
                        <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 12 }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0F172A',
                            borderColor: '#1E293B',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Line
                          type="monotone"
                          dataKey="actualStability"
                          name="Actual Stability"
                          stroke="#3B82F6"
                          strokeWidth={2}
                        />
                        <Line
                          type="monotone"
                          dataKey="counterfactualStability"
                          name="Counterfactual Stability"
                          stroke="#F59E0B"
                          strokeWidth={2}
                          strokeDasharray="5 5"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Stakeholder & Trade-off Analysis */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-3">
                  <h3 className="text-base font-semibold text-white">
                    Trade-Off Explanation
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {comparison.explanation}
                  </p>
                  <ul className="space-y-2 pt-2 border-t border-slate-800 text-xs text-slate-300 list-disc pl-4">
                    {comparison.majorTradeOffs.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>

                <div className="lg:col-span-7 rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-3">
                  <h3 className="text-base font-semibold text-white">
                    Stakeholder Trust Comparison
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {comparison.stakeholderComparison.map((sc) => (
                      <div
                        key={sc.stakeholderId}
                        className="p-3.5 rounded-lg bg-[#111B30] border border-slate-800 space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-white">{sc.role}</span>
                          <span className="font-mono tabular-nums text-slate-300">
                            {sc.actualTrust} vs{' '}
                            <span className="text-amber-300">{sc.alternativeTrust}</span>
                          </span>
                        </div>
                        <p className="text-slate-400 line-clamp-2">
                          <strong className="text-slate-300">Alt reaction:</strong>{' '}
                          {sc.alternativeReaction}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
};

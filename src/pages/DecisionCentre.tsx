import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  GitCompare,
  Sparkles,
  X,
} from 'lucide-react';
import { KPI_META } from '../data/scenario';
import { KPI_KEYS } from '../engine/consequenceEngine';
import {
  getSessionDecisionOptions,
  getSessionStageMetadata,
} from '../engine/simulationEngine';
import { requestStrategicAnalysis, StrategicAnalysisResponse } from '../services/aiService';
import { DecisionOption, SimulationSession } from '../types/simulation';
import { NavSectionId } from '../components/layout/AppShell';

interface DecisionCentreProps {
  session: SimulationSession;
  forceDemoAI: boolean;
  onConfirmDecision: (option: DecisionOption) => void;
  onNavigate: (nav: NavSectionId) => void;
}

export const DecisionCentre: React.FC<DecisionCentreProps> = ({
  session,
  forceDemoAI,
  onConfirmDecision,
  onNavigate,
}) => {
  const pendingStage = session.pendingDecisionStage;
  const stageOptions = pendingStage ? getSessionDecisionOptions(session, pendingStage) : [];

  const [selectedOptionId, setSelectedOptionId] = useState<string>(
    stageOptions[0]?.id ?? ''
  );
  const [compareMode, setCompareMode] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<Record<string, StrategicAnalysisResponse>>({});
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);

  const selectedOption =
    stageOptions.find((o) => o.id === selectedOptionId) ?? stageOptions[0];

  const handleAnalyzeOption = async (option: DecisionOption) => {
    setAnalyzingId(option.id);
    const res = await requestStrategicAnalysis({
      session,
      analysisType: 'decision_option',
      option,
      forceDemoMode: forceDemoAI,
    });
    setAiAnalysis((prev) => ({ ...prev, [option.id]: res }));
    setAnalyzingId(null);
  };

  const handleConfirm = () => {
    if (!selectedOption) return;
    setConfirmModalOpen(false);
    onConfirmDecision(selectedOption);
    // Reset selection to next stage's first option after update
    const nextStage = pendingStage && pendingStage < 3 ? ((pendingStage + 1) as 1 | 2 | 3) : null;
    if (nextStage) {
      const nextOpts = getSessionDecisionOptions(session, nextStage);
      setSelectedOptionId(nextOpts[0]?.id ?? '');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-slate-400">
            {pendingStage
              ? `${getSessionStageMetadata(session, pendingStage).title} · ${getSessionStageMetadata(session, pendingStage).hourWindow}`
              : 'All 3 Strategic Mandates Completed'}
          </div>
          <h1 className="text-2xl font-semibold text-white">Strategic Decision Centre</h1>
          <p className="text-sm text-slate-300 max-w-3xl">
            {pendingStage
              ? getSessionStageMetadata(session, pendingStage).objective
              : 'You have completed every strategic decision across the 72-hour mandate. Inspect your decision archive, Butterfly Effect traces, or Leadership Passport.'}
          </p>
        </div>

        {pendingStage && (
          <button
            type="button"
            onClick={() => setCompareMode((m) => !m)}
            className={`px-4 py-2.5 rounded-lg text-xs font-medium border flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
              compareMode
                ? 'bg-blue-600/20 border-blue-500/50 text-blue-200'
                : 'bg-[#111B30] border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            <GitCompare className="w-4 h-4" />
            <span>{compareMode ? 'Exit Comparison Matrix' : 'Compare All 3 Options'}</span>
          </button>
        )}
      </section>

      {/* Active Stage Decision Workspace */}
      {pendingStage && selectedOption ? (
        compareMode ? (
          <section className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 overflow-x-auto">
            <h2 className="text-base font-semibold text-white mb-4">
              Stage {pendingStage} Strategic Trade-Off Comparison
            </h2>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-3 pr-4 font-medium">Dimension</th>
                  {stageOptions.map((opt) => (
                    <th key={opt.id} className="py-3 px-4 font-semibold text-white">
                      {opt.code}. {opt.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                <tr>
                  <td className="py-3 pr-4 text-slate-400">Primary Trade-off</td>
                  {stageOptions.map((opt) => (
                    <td key={opt.id} className="py-3 px-4 text-slate-300">
                      {opt.shortTermImplications}
                    </td>
                  ))}
                </tr>
                {KPI_KEYS.map((key) => (
                  <tr key={key}>
                    <td className="py-2.5 pr-4 text-slate-300">{KPI_META[key].label}</td>
                    {stageOptions.map((opt) => {
                      const d = opt.kpiDeltas[key];
                      return (
                        <td
                          key={opt.id}
                          className={`py-2.5 px-4 font-mono tabular-nums font-medium ${
                            d > 0
                              ? 'text-teal-400'
                              : d < 0
                              ? 'text-red-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {d > 0 ? `+${d}` : d} pts
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr>
                  <td className="py-3 pr-4 text-slate-400">Action</td>
                  {stageOptions.map((opt) => (
                    <td key={opt.id} className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOptionId(opt.id);
                          setCompareMode(false);
                        }}
                        className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-medium whitespace-nowrap"
                      >
                        Select Option {opt.code}
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </section>
        ) : (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Option Selector Cards */}
            <div className="lg:col-span-5 space-y-3">
              {stageOptions.map((opt) => {
                const isSelected = opt.id === selectedOption.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedOptionId(opt.id)}
                    aria-pressed={isSelected}
                    className={`w-full text-left rounded-xl p-5 border transition-colors space-y-2 ${
                      isSelected
                        ? 'bg-[#121D35] border-blue-500/60'
                        : 'bg-[#0D1526] border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-blue-300 font-semibold">
                        Option {opt.code}
                      </span>
                      <span className="font-mono tabular-nums text-slate-400">
                        +{opt.estimatedTimeHours}h progression
                      </span>
                    </div>
                    <h2 className="text-base font-semibold text-white">{opt.title}</h2>
                    <p className="text-xs text-slate-300 leading-relaxed">{opt.subtitle}</p>
                    <div className="pt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-slate-400">
                      <span>
                        Fin:{' '}
                        <strong
                          className={
                            opt.kpiDeltas.financialHealth >= 0 ? 'text-teal-400' : 'text-red-400'
                          }
                        >
                          {opt.kpiDeltas.financialHealth >= 0
                            ? `+${opt.kpiDeltas.financialHealth}`
                            : opt.kpiDeltas.financialHealth}
                        </strong>
                      </span>
                      <span>
                        Staff:{' '}
                        <strong
                          className={
                            opt.kpiDeltas.employeeTrust >= 0 ? 'text-teal-400' : 'text-red-400'
                          }
                        >
                          {opt.kpiDeltas.employeeTrust >= 0
                            ? `+${opt.kpiDeltas.employeeTrust}`
                            : opt.kpiDeltas.employeeTrust}
                        </strong>
                      </span>
                      <span>
                        Ops:{' '}
                        <strong
                          className={
                            opt.kpiDeltas.operationalEfficiency >= 0
                              ? 'text-teal-400'
                              : 'text-red-400'
                          }
                        >
                          {opt.kpiDeltas.operationalEfficiency >= 0
                            ? `+${opt.kpiDeltas.operationalEfficiency}`
                            : opt.kpiDeltas.operationalEfficiency}
                        </strong>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Detailed Briefing & Confirmation Panel */}
            <div className="lg:col-span-7 rounded-xl bg-[#0D1526] border border-slate-800/80 p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800/80 pb-4">
                <div className="space-y-1">
                  <div className="text-xs font-mono text-blue-300">
                    Option {selectedOption.code} · Stage {selectedOption.stage} Directive
                  </div>
                  <h2 className="text-xl font-semibold text-white">
                    {selectedOption.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleAnalyzeOption(selectedOption)}
                  disabled={analyzingId === selectedOption.id}
                  className="px-3.5 py-2 rounded-lg bg-[#111B30] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                  <span>
                    {analyzingId === selectedOption.id ? 'Analysing...' : 'Ask AI for Analysis'}
                  </span>
                </button>
              </div>

              <p className="text-sm text-slate-200 leading-relaxed">
                {selectedOption.description}
              </p>

              {aiAnalysis[selectedOption.id] && (
                <div className="p-4 rounded-lg bg-[#111B30] border border-blue-500/30 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-blue-300">
                      {aiAnalysis[selectedOption.id].headline}
                    </span>
                    <span className="text-slate-400">
                      {aiAnalysis[selectedOption.id].source === 'gemini'
                        ? 'Gemini AI'
                        : 'Local Demo Fallback'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {aiAnalysis[selectedOption.id].strategicInsight}
                  </p>
                  <p className="text-xs text-amber-300">
                    Watchpoint: {aiAnalysis[selectedOption.id].recommendedWatchpoint}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-[#111B30] border border-slate-800 space-y-2">
                  <div className="text-xs font-semibold text-teal-400">Expected Benefits</div>
                  <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                    {selectedOption.expectedBenefits.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-lg bg-[#111B30] border border-slate-800 space-y-2">
                  <div className="text-xs font-semibold text-amber-400">Potential Risks</div>
                  <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                    {selectedOption.potentialRisks.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <div className="font-semibold text-slate-200">Short-Term Implications</div>
                  <p className="text-slate-400 leading-relaxed">
                    {selectedOption.shortTermImplications}
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-slate-200">Long-Term Implications</div>
                  <p className="text-slate-400 leading-relaxed">
                    {selectedOption.longTermImplications}
                  </p>
                </div>
              </div>

              <div className="text-xs space-y-1">
                <div className="font-semibold text-slate-200">
                  Implementation Considerations
                </div>
                <p className="text-slate-400">{selectedOption.implementationConsiderations}</p>
              </div>

              {/* Expected Stakeholder Reactions */}
              <div className="space-y-2 pt-2 border-t border-slate-800/80">
                <div className="text-xs font-semibold text-slate-200">
                  Projected Stakeholder Reactions
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {selectedOption.stakeholderReactions.map((sr) => {
                    const person = session.stakeholders[sr.stakeholderId];
                    return (
                      <div
                        key={sr.stakeholderId}
                        className="p-3 rounded-lg bg-[#0A1020] border border-slate-800 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-white">{person.role}</span>
                          <span
                            className={`font-mono tabular-nums ${
                              sr.trustDelta >= 0 ? 'text-teal-400' : 'text-red-400'
                            }`}
                          >
                            {sr.trustDelta >= 0 ? `+${sr.trustDelta}` : sr.trustDelta} trust
                          </span>
                        </div>
                        <p className="text-slate-400 line-clamp-2">{sr.reaction}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmModalOpen(true)}
                  className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white flex items-center gap-2 whitespace-nowrap"
                >
                  <span>Confirm Option {selectedOption.code} Directive</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>
        )
      ) : (
        <section className="rounded-xl bg-[#0D1526] border border-teal-500/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-teal-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-white">
                72-Hour Decision Mandate Complete
              </h2>
              <p className="text-xs text-slate-300">
                All three strategic stages have been executed. Explore the Butterfly Effect Lab to run What-If comparisons or open your Leadership Intelligence Passport.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('butterfly')}
              className="px-4 py-2 rounded-lg bg-[#111B30] border border-slate-700 text-xs font-medium text-white whitespace-nowrap"
            >
              Open What-If Lab
            </button>
            <button
              type="button"
              onClick={() => onNavigate('passport')}
              className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-xs font-medium text-white whitespace-nowrap"
            >
              Leadership Passport
            </button>
          </div>
        </section>
      )}

      {/* Recorded Decision History */}
      <section className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-4">
        <h2 className="text-base font-semibold text-white">Recorded Decision History</h2>
        {session.history.decisions.length === 0 ? (
          <p className="text-xs text-slate-400">
            No strategic directives confirmed yet. Decisions recorded here feed the Butterfly Effect Engine and Leadership Passport.
          </p>
        ) : (
          <div className="space-y-3">
            {session.history.decisions.map((dec) => (
              <div
                key={dec.decisionId}
                className="p-4 rounded-lg bg-[#111B30] border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="text-xs font-mono text-slate-400">
                    Stage {dec.stage} · Hour {dec.hourMade} · Option {dec.option.code}
                  </div>
                  <div className="text-sm font-semibold text-white">{dec.option.title}</div>
                  <p className="text-xs text-slate-300">{dec.outcomeSummary}</p>
                </div>
                <div className="flex flex-wrap gap-3 font-mono tabular-nums text-xs shrink-0">
                  {KPI_KEYS.map((k) => {
                    const d = dec.appliedDeltas[k];
                    return (
                      <div key={k} className="px-2.5 py-1 rounded bg-[#0A1020] border border-slate-800">
                        <span className="text-slate-400">{KPI_META[k].shortLabel}: </span>
                        <span className={d >= 0 ? 'text-teal-400' : 'text-red-400'}>
                          {d >= 0 ? `+${d}` : d}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Decision Summary Confirmation Dialog */}
      {confirmModalOpen && selectedOption && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
          role="dialog"
          aria-modal="true"
          aria-labelledby="decision-confirm-title"
        >
          <div className="w-full max-w-lg rounded-xl bg-[#0D1526] border border-slate-800 p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <h2 id="decision-confirm-title" className="text-lg font-semibold text-white">
                    Confirm Strategic Directive
                  </h2>
                  <p className="text-xs text-slate-400">
                    Stage {selectedOption.stage} · Advances clock +{selectedOption.estimatedTimeHours}h
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                aria-label="Close confirmation dialog"
                className="p-1.5 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-lg bg-[#111B30] border border-slate-800 space-y-2">
              <div className="text-sm font-semibold text-white">
                Option {selectedOption.code}: {selectedOption.title}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {selectedOption.shortTermImplications}
              </p>
              <div className="pt-2 border-t border-slate-800 grid grid-cols-5 gap-2 text-center font-mono tabular-nums text-xs">
                {KPI_KEYS.map((k) => {
                  const d = selectedOption.kpiDeltas[k];
                  return (
                    <div key={k}>
                      <div className="text-[10px] text-slate-400">{KPI_META[k].shortLabel}</div>
                      <div className={d >= 0 ? 'text-teal-400 font-semibold' : 'text-red-400 font-semibold'}>
                        {d >= 0 ? `+${d}` : d}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 bg-slate-900 border border-slate-700 hover:text-white"
              >
                Review Again
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-500"
              >
                Execute Decision
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

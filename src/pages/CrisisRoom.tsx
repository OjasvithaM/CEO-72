import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Newspaper,
  Sparkles,
} from 'lucide-react';
import { getSessionStageMetadata } from '../engine/simulationEngine';
import { requestStrategicAnalysis, StrategicAnalysisResponse } from '../services/aiService';
import { SimulationSession } from '../types/simulation';
import { NavSectionId } from '../components/layout/AppShell';

interface CrisisRoomProps {
  session: SimulationSession;
  forceDemoAI: boolean;
  onResolveEvent: (eventId: string, actionId: string) => void;
  onRunTacticalSprint: (focus: 'operations' | 'workforce' | 'customer' | 'investor') => void;
  onNavigate: (nav: NavSectionId) => void;
}

export const CrisisRoom: React.FC<CrisisRoomProps> = ({
  session,
  forceDemoAI,
  onResolveEvent,
  onRunTacticalSprint,
  onNavigate,
}) => {
  const { company, history } = session;
  const [narration, setNarration] = useState<StrategicAnalysisResponse | null>(null);
  const [loadingNarration, setLoadingNarration] = useState(false);

  const activeEvents = history.events.filter((e) => !e.isResolved);
  const resolvedEvents = history.events.filter((e) => e.isResolved);
  const progressPercent = Math.round((company.hoursElapsed / 72) * 100);
  const currentStageMeta = getSessionStageMetadata(session, company.stage);

  const handleGenerateBrief = async () => {
    setLoadingNarration(true);
    const result = await requestStrategicAnalysis({
      session,
      analysisType: 'crisis_briefing',
      forceDemoMode: forceDemoAI,
    });
    setNarration(result);
    setLoadingNarration(false);
  };

  return (
    <div className="space-y-6">
      {/* Live 72-Hour Timeline Banner */}
      <section className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-slate-400">
              {currentStageMeta.hourWindow} · Crisis Severity:{' '}
              <span className="capitalize text-amber-300 font-medium">
                {company.crisisSeverity}
              </span>
            </div>
            <h1 className="text-2xl font-semibold text-white">Living Crisis Room</h1>
            <p className="text-sm text-slate-300 max-w-3xl">
              {currentStageMeta.briefing}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleGenerateBrief}
              disabled={loadingNarration}
              className="px-4 py-2.5 rounded-lg bg-[#111B30] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-2 whitespace-nowrap disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              <span>{loadingNarration ? 'Analysing Situation...' : 'AI Crisis Briefing'}</span>
            </button>

            {session.pendingDecisionStage && (
              <button
                type="button"
                onClick={() => onNavigate('decisions')}
                className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white flex items-center gap-2 whitespace-nowrap"
              >
                <span>Open Stage {session.pendingDecisionStage} Decision</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 72-Hour Progression Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-400">
            <span>Hr 0 (Crisis Start)</span>
            <span className="text-blue-300 font-semibold">
              Hour {company.hoursElapsed} / 72 ({progressPercent}%)
            </span>
            <span>Hr 72 (Board Evaluation)</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
            <div
              className="h-full bg-blue-500 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-1 text-xs">
            {([1, 2, 3] as const).map((st) => {
              const stMeta = getSessionStageMetadata(session, st);
              return (
                <div
                  key={st}
                  className={`py-2 px-3 rounded-lg border ${
                    company.stage === st
                      ? 'border-blue-500/40 bg-blue-950/20 text-blue-200'
                      : 'border-slate-800/70 bg-[#0A1020] text-slate-400'
                  }`}
                >
                  <div className="font-mono text-[11px]">{stMeta.hourWindow}</div>
                  <div className="font-medium truncate">{stMeta.title}</div>
                </div>
              );
            })}
          </div>
        </div>

        {narration && (
          <div className="p-4 rounded-lg bg-[#111B30] border border-blue-500/30 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-blue-300">{narration.headline}</span>
              <span className="text-slate-400">
                {narration.source === 'gemini'
                  ? 'Generated by Gemini'
                  : `Local Demo Fallback (${narration.fallbackReason ?? 'Offline'})`}
              </span>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">{narration.strategicInsight}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800 text-xs">
              <div>
                <span className="text-slate-400">Key Trade-off: </span>
                <span className="text-slate-200">{narration.primaryTradeOff}</span>
              </div>
              <div>
                <span className="text-slate-400">Watchpoint: </span>
                <span className="text-amber-300">{narration.recommendedWatchpoint}</span>
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active Crisis Escalations & Tactical CEO Actions */}
        <section className="lg:col-span-7 space-y-5">
          <div className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Triggered Crisis Escalations
                </h2>
                <p className="text-xs text-slate-400">
                  Deterministic events triggered when KPI thresholds fall below operating limits
                </p>
              </div>
              <span className="font-mono tabular-nums text-xs text-slate-300">
                {activeEvents.length} active · {resolvedEvents.length} resolved
              </span>
            </div>

            {activeEvents.length === 0 ? (
              <div className="p-5 rounded-lg bg-[#111B30] border border-slate-800 text-center space-y-2">
                <CheckCircle2 className="w-6 h-6 text-teal-400 mx-auto" />
                <div className="text-sm font-medium text-white">
                  No Unresolved Threshold Escalations
                </div>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  {company.status === 'completed'
                    ? 'The 72-hour simulation has concluded. Review your Leadership Passport or compare counterfactual paths.'
                    : 'All active KPIs are currently within containment or awaiting your next strategic stage decision.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {activeEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-4 rounded-lg bg-[#111B30] border border-red-500/35 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                          <span className="uppercase tracking-wide font-semibold text-red-300">
                            {ev.severity}
                          </span>
                          <span className="text-slate-500" aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-slate-400">
                            Triggered Hr {ev.hourTriggered}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-white">{ev.title}</h3>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{ev.description}</p>
                    <div className="text-xs text-amber-300 bg-amber-950/25 border border-amber-500/20 rounded-md px-3 py-2">
                      Trigger Cause: {ev.triggerReason}
                    </div>

                    {company.status === 'active' && (
                      <div className="space-y-2 pt-1">
                        <div className="text-xs font-medium text-slate-400">
                          Select CEO Crisis Intervention:
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {ev.actionOptions.map((act) => (
                            <button
                              key={act.id}
                              type="button"
                              onClick={() => onResolveEvent(ev.id, act.id)}
                              className="text-left p-3 rounded-lg bg-[#0A1020] hover:bg-slate-800/80 border border-slate-700 hover:border-blue-500/50 transition-colors space-y-1"
                            >
                              <div className="text-xs font-semibold text-white">
                                {act.label}
                              </div>
                              <div className="text-[11px] font-mono tabular-nums text-slate-400">
                                Advances +{act.hoursCost}h simulated time
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {resolvedEvents.length > 0 && (
              <div className="pt-3 border-t border-slate-800 space-y-2">
                <div className="text-xs font-medium text-slate-400">Resolved Interventions</div>
                {resolvedEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3 rounded-lg bg-[#0A1020] border border-slate-800 flex items-start gap-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                    <div className="text-xs space-y-0.5">
                      <div className="font-medium text-slate-200">{ev.title}</div>
                      <div className="text-slate-400">{ev.resolutionNote}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Deliberate 4-Hour Tactical CEO Actions */}
          <div className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Deliberate Operational Sprints (+4h)
              </h2>
              <p className="text-xs text-slate-400">
                Advance the 72-hour clock deliberately to address targeted bottlenecks before committing your next stage directive
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  id: 'operations' as const,
                  title: 'Supply-Chain Telemetry Sweep',
                  effect: '+2 Operational Efficiency · +3 Operations Trust · +4h',
                },
                {
                  id: 'workforce' as const,
                  title: 'Frontline Manager Listening Session',
                  effect: '+2 Employee Trust · +3 Workforce Trust · +4h',
                },
                {
                  id: 'customer' as const,
                  title: 'Storefront Checkout Friction Audit',
                  effect: '+2 Customer Satisfaction · +3 Customer Trust · +4h',
                },
                {
                  id: 'investor' as const,
                  title: 'Working-Capital & Inventory Audit',
                  effect: '+2 Financial Health · +3 Investor Trust · +4h',
                },
              ].map((sprint) => (
                <button
                  key={sprint.id}
                  type="button"
                  disabled={
                    company.status === 'completed' ||
                    (session.pendingDecisionStage !== null && company.hoursElapsed >= 68)
                  }
                  onClick={() => onRunTacticalSprint(sprint.id)}
                  className="text-left p-3.5 rounded-lg bg-[#111B30] hover:bg-slate-800/70 border border-slate-800 hover:border-blue-500/40 transition-colors disabled:opacity-45 disabled:cursor-not-allowed space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-white">{sprint.title}</span>
                    <Clock className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  </div>
                  <div className="text-xs font-mono tabular-nums text-slate-400">
                    {sprint.effect}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Live Business News & Dispatch Feed */}
        <section className="lg:col-span-5 rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-blue-400" />
              <h2 className="text-base font-semibold text-white">Business News & Dispatch</h2>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-400">
              {history.newsFeed.length} items
            </span>
          </div>

          <div className="space-y-3 max-h-[620px] overflow-y-auto pr-1">
            {history.newsFeed.map((news) => (
              <article
                key={news.id}
                className="p-3.5 rounded-lg bg-[#111B30] border border-slate-800/80 space-y-1.5"
              >
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="font-mono tabular-nums text-blue-300">
                    Hr {news.hour}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{news.source}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      news.tone === 'critical'
                        ? 'text-red-400'
                        : news.tone === 'warning'
                        ? 'text-amber-400'
                        : news.tone === 'positive'
                        ? 'text-teal-400'
                        : 'text-slate-300'
                    }
                  >
                    {news.tone}
                  </span>
                </div>
                <h3 className="text-sm font-medium text-white">{news.headline}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{news.summary}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { Award, Download, Printer, Sparkles } from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { generateLeadershipAssessment } from '../engine/assessmentEngine';
import { requestStrategicAnalysis, StrategicAnalysisResponse } from '../services/aiService';
import { SimulationSession } from '../types/simulation';
import { NavSectionId } from '../components/layout/AppShell';

interface LeadershipPassportProps {
  session: SimulationSession;
  forceDemoAI: boolean;
  onNavigate: (nav: NavSectionId) => void;
}

export const LeadershipPassport: React.FC<LeadershipPassportProps> = ({
  session,
  forceDemoAI,
  onNavigate,
}) => {
  const assessment = useMemo(() => generateLeadershipAssessment(session), [session]);
  const [aiNarrative, setAiNarrative] = useState<StrategicAnalysisResponse | null>(null);
  const [loadingNarrative, setLoadingNarrative] = useState(false);

  const radarData = assessment.dimensions.map((d) => ({
    dimension: d.label.replace(' Decision-Making', '').replace(' Awareness', ''),
    score: d.score,
  }));

  const handleGenerateCommentary = async () => {
    setLoadingNarrative(true);
    const res = await requestStrategicAnalysis({
      session,
      analysisType: 'leadership_summary',
      forceDemoMode: forceDemoAI,
    });
    setAiNarrative(res);
    setLoadingNarrative(false);
  };

  const handleExportReport = () => {
    const payload = {
      ceoName: session.ceoName,
      company: session.company.companyName,
      hoursElapsed: session.company.hoursElapsed,
      stabilityIndex: session.company.stabilityIndex,
      assessment,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ceo72-leadership-passport-${session.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="print-surface rounded-xl bg-[#0D1526] border border-slate-800/80 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-slate-400">
            {session.ceoName} · {session.company.companyName} ·{' '}
            {session.company.hoursElapsed}/72 Simulated Hours Recorded
          </div>
          <h1 className="text-2xl font-semibold text-white">
            Leadership Intelligence Passport
          </h1>
          <p className="text-sm text-slate-300 max-w-3xl">
            Evidence-based executive assessment grounded strictly in your recorded strategic directives, crisis interventions, and stakeholder consultations.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0">
          {assessment.hasSufficientEvidence && (
            <>
              <button
                type="button"
                onClick={handleGenerateCommentary}
                disabled={loadingNarrative}
                className="px-3.5 py-2 rounded-lg bg-[#111B30] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-2 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                <span>{loadingNarrative ? 'Synthesising...' : 'AI Executive Narrative'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 rounded-lg bg-[#111B30] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-2 whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print View</span>
              </button>
              <button
                type="button"
                onClick={handleExportReport}
                className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white flex items-center gap-2 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
            </>
          )}
        </div>
      </section>

      {!assessment.hasSufficientEvidence ? (
        <section className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-10 text-center space-y-4">
          <Award className="w-9 h-9 text-blue-400 mx-auto" />
          <div className="space-y-1.5 max-w-lg mx-auto">
            <h2 className="text-lg font-semibold text-white">
              Assessment Pending Executive Evidence
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              {assessment.executiveSummary}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('boardroom')}
              className="px-4 py-2 rounded-lg bg-[#111B30] border border-slate-700 text-xs font-medium text-white"
            >
              Consult Boardroom
            </button>
            <button
              type="button"
              onClick={() => onNavigate('decisions')}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white"
            >
              Confirm Stage 1 Decision
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Overall Score & 5-Dimension Radar */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="print-surface lg:col-span-7 rounded-xl bg-[#0D1526] border border-slate-800/80 p-6 flex flex-col justify-between space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-medium text-teal-400">
                    {assessment.readinessTier}
                  </div>
                  <h2 className="text-xl font-semibold text-white">
                    Executive Outcome Summary
                  </h2>
                </div>
                <div className="px-5 py-3 rounded-lg bg-[#111B30] border border-slate-800 text-center shrink-0">
                  <div className="text-[11px] text-slate-400">Overall Score</div>
                  <div className="font-mono tabular-nums text-3xl font-semibold text-white">
                    {assessment.overallScore}
                    <span className="text-sm text-slate-400">/100</span>
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">
                {assessment.executiveSummary}
              </p>

              {aiNarrative && (
                <div className="p-4 rounded-lg bg-[#111B30] border border-blue-500/30 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-blue-300">
                      {aiNarrative.headline}
                    </span>
                    <span className="text-slate-400">
                      {aiNarrative.source === 'gemini' ? 'Gemini AI' : 'Local Demo Fallback'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {aiNarrative.strategicInsight}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-slate-800/80">
                {assessment.dimensions.map((dim) => (
                  <div key={dim.key} className="space-y-1">
                    <div className="text-[11px] text-slate-400 leading-tight">{dim.label}</div>
                    <div className="font-mono tabular-nums text-lg font-semibold text-white">
                      {dim.score}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="print-surface lg:col-span-5 rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-3">
              <h2 className="text-base font-semibold text-white">
                Five-Dimension Competency Radar
              </h2>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData} outerRadius="72%">
                    <PolarGrid stroke="#1E293B" />
                    <PolarAngleAxis dataKey="dimension" tick={{ fill: '#CBD5E1', fontSize: 12 }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 10 }} />
                    <Radar
                      name="Leadership Score"
                      dataKey="score"
                      stroke="#14B8A6"
                      fill="#14B8A6"
                      fillOpacity={0.28}
                    />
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
          </section>

          {/* Strengths, Improvements, Recommendations */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="print-surface rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-teal-400">Demonstrated Strengths</h3>
              <ul className="space-y-2.5 text-xs text-slate-300 leading-relaxed list-disc pl-4">
                {assessment.strengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>

            <div className="print-surface rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-amber-400">Areas for Development</h3>
              <ul className="space-y-2.5 text-xs text-slate-300 leading-relaxed list-disc pl-4">
                {assessment.areasForImprovement.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>

            <div className="print-surface rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-blue-400">
                Personalised Recommendations
              </h3>
              <ul className="space-y-2.5 text-xs text-slate-300 leading-relaxed list-disc pl-4">
                {assessment.recommendations.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          </section>

          {/* Dimension Evidence Matrix */}
          <section className="print-surface rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-4">
            <h2 className="text-base font-semibold text-white">
              Recorded Simulation Evidence by Dimension
            </h2>
            <div className="divide-y divide-slate-800/80">
              {assessment.dimensions.map((dim) => (
                <div key={dim.key} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm font-semibold text-white">{dim.label}</span>
                    <span className="font-mono tabular-nums text-sm font-semibold text-teal-400">
                      {dim.score}/100
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{dim.rationale}</p>
                  {dim.evidence.length > 0 && (
                    <ul className="text-xs text-slate-400 space-y-1 list-disc pl-4 pt-1">
                      {dim.evidence.slice(0, 3).map((ev) => (
                        <li key={ev}>{ev}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};

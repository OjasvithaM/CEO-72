import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Handshake,
  Send,
  ShieldAlert,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { KPI_META } from '../data/scenario';
import { buildNegotiationStakeholders } from '../engine/negotiationEngine';
import {
  concludeNegotiationSession,
  fetchNegotiations,
  sendNegotiationTurn,
  startNegotiationSession,
} from '../services/ecosystemService';
import {
  NegotiationCategory,
  NegotiationOutcome,
  NegotiationSession,
  NegotiationStatus,
  SimulationSession,
} from '../types/simulation';
import { NavSectionId } from '../components/layout/AppShell';

interface DealMasterProps {
  session: SimulationSession;
  forceDemoAI: boolean;
  onApplyNegotiationOutcome: (outcome: NegotiationOutcome) => void;
  onNavigate: (nav: NavSectionId) => void;
}

const CATEGORY_LIST: { id: NegotiationCategory; label: string }[] = [
  { id: 'investor', label: 'Investor' },
  { id: 'supplier', label: 'Supplier' },
  { id: 'partner', label: 'Partner' },
  { id: 'executive', label: 'Executive' },
  { id: 'customer', label: 'Customer' },
  { id: 'regulator', label: 'Regulator' },
];

export const DealMaster: React.FC<DealMasterProps> = ({
  session,
  forceDemoAI,
  onApplyNegotiationOutcome,
  onNavigate,
}) => {
  const profiles = useMemo(
    () => buildNegotiationStakeholders(session.company.companyName),
    [session.company.companyName]
  );

  const [selectedCategory, setSelectedCategory] = useState<NegotiationCategory>('investor');
  const [negotiations, setNegotiations] = useState<NegotiationSession[]>([]);
  const [activeNegId, setActiveNegId] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [includeProposal, setIncludeProposal] = useState(false);

  // Proposal form fields
  const [propHeadline, setPropHeadline] = useState('Phased 90-Day Milestone Covenant');
  const [propFinance, setPropFinance] = useState<'conservative' | 'balanced' | 'aggressive'>('balanced');
  const [propTimeline, setPropTimeline] = useState(12);
  const [propConcession, setPropConcession] = useState<'firm' | 'moderate' | 'generous'>('moderate');
  const [propGuarantee, setPropGuarantee] = useState(
    'Bi-weekly KPI verification gate with shared governance sign-off'
  );

  const [closureTerms, setClosureTerms] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    fetchNegotiations(session.id).then((list) => {
      if (!active) return;
      setNegotiations(list);
      const match = list.find((n) => n.stakeholder.category === selectedCategory);
      setActiveNegId(match?.id ?? null);
    });
    return () => {
      active = false;
    };
  }, [session.id, selectedCategory]);

  const activeNeg =
    negotiations.find((n) => n.id === activeNegId) ??
    negotiations.find((n) => n.stakeholder.category === selectedCategory) ??
    null;

  const profile = activeNeg?.stakeholder ?? profiles[selectedCategory];

  const handleStartRoom = async (category: NegotiationCategory) => {
    setErrorMsg('');
    setLoading(true);
    const res = await startNegotiationSession({
      simulationSessionId: session.id,
      category,
      companyName: session.company.companyName,
    });
    setLoading(false);
    if (!res.ok || !res.negotiation) {
      setErrorMsg(res.error || 'Could not initiate negotiation session.');
      return;
    }
    setNegotiations((prev) => [res.negotiation!, ...prev]);
    setActiveNegId(res.negotiation.id);
  };

  const handleSendTurn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeNeg) return;
    const text = messageInput.trim();
    if (!text) {
      setErrorMsg('Enter a negotiation statement or proposal rationale before sending.');
      return;
    }
    setErrorMsg('');
    setLoading(true);

    const res = await sendNegotiationTurn({
      negotiationId: activeNeg.id,
      userMessage: text,
      proposal: includeProposal
        ? {
            headline: propHeadline.trim() || 'Executive Proposal',
            financialCommitment: propFinance,
            timelineWeeks: propTimeline,
            concessionLevel: propConcession,
            governanceGuarantee: propGuarantee.trim(),
            termsSummary: text,
          }
        : undefined,
      session,
      forceDemoMode: forceDemoAI,
    });

    setLoading(false);
    if (!res.ok || !res.negotiation) {
      setErrorMsg(res.error || 'Failed to deliver negotiation response.');
      return;
    }

    setNegotiations((prev) =>
      prev.map((n) => (n.id === res.negotiation!.id ? res.negotiation! : n))
    );
    setMessageInput('');
    setIncludeProposal(false);
  };

  const handleConclude = async (status: Exclude<NegotiationStatus, 'active'>) => {
    if (!activeNeg) return;
    setErrorMsg('');
    setLoading(true);
    const terms =
      closureTerms.trim() ||
      activeNeg.proposals[activeNeg.proposals.length - 1]?.headline ||
      activeNeg.latestCounteroffer ||
      `${profile.organisation} executive alignment compact`;

    const res = await concludeNegotiationSession({
      negotiationId: activeNeg.id,
      status,
      agreementTerms: terms,
      sessionSnapshot: session,
      forceDemoMode: forceDemoAI,
    });
    setLoading(false);

    if (!res.ok || !res.negotiation || !res.outcome) {
      setErrorMsg(res.error || 'Failed to conclude negotiation.');
      return;
    }

    setNegotiations((prev) =>
      prev.map((n) => (n.id === res.negotiation!.id ? res.negotiation! : n))
    );
    onApplyNegotiationOutcome(res.outcome);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-slate-400">
            DealMaster AI Negotiation Arena · Linked to {session.company.companyName} (Hour{' '}
            {session.company.hoursElapsed}/72)
          </div>
          <h1 className="text-2xl font-semibold text-white">DealMaster Boardroom Negotiations</h1>
          <p className="text-sm text-slate-300 max-w-3xl">
            Negotiate binding compacts across 6 stakeholder counterparties. Every accepted, partial, or rejected deal propagates directly into live CEO 72 KPIs, stakeholder trust, and the Butterfly Effect timeline.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="px-3.5 py-2 rounded-lg bg-[#111B30] border border-slate-800 text-xs">
            <div className="text-slate-400">Closed Deals in Session</div>
            <div className="font-mono tabular-nums font-semibold text-white">
              {(session.negotiationOutcomes ?? []).length} Applied
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('butterfly')}
            className="px-4 py-2.5 rounded-lg bg-[#111B30] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-2 whitespace-nowrap"
          >
            <span>Inspect Butterfly Impact</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Stakeholder Category Selector */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {CATEGORY_LIST.map((cat) => {
          const p = profiles[cat.id];
          const existing = negotiations.find((n) => n.stakeholder.category === cat.id);
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.id);
                setActiveNegId(existing?.id ?? null);
                setErrorMsg('');
              }}
              className={`p-3.5 rounded-xl border text-left transition-colors ${
                isSelected
                  ? 'bg-blue-950/30 border-blue-500/50'
                  : 'bg-[#0D1526] border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">{cat.label}</span>
                {existing && (
                  <span
                    className={`font-mono text-[11px] ${
                      existing.status === 'accepted'
                        ? 'text-teal-400'
                        : existing.status === 'rejected'
                        ? 'text-red-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {existing.status}
                  </span>
                )}
              </div>
              <div className="mt-1 text-xs text-slate-300 truncate">{p.name}</div>
              <div className="text-[11px] text-slate-400 truncate">{p.organisation}</div>
            </button>
          );
        })}
      </section>

      {/* Main Negotiation Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Stakeholder Profile & Objectives */}
        <aside className="lg:col-span-4 rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 space-y-5">
          <div>
            <div className="text-xs text-blue-300 font-medium capitalize">
              {profile.category} Counterparty
            </div>
            <h2 className="text-lg font-semibold text-white mt-0.5">{profile.name}</h2>
            <div className="text-xs text-slate-400">
              {profile.role} · {profile.organisation}
            </div>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">{profile.personality}</p>
          </div>

          {/* Flexibility & Impact Focus */}
          <div className="p-3.5 rounded-lg bg-[#111B30] border border-slate-800 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Counterparty Flexibility</span>
              <span className="font-mono tabular-nums font-semibold text-white">
                {activeNeg ? activeNeg.flexibilityRemaining : profile.flexibility}/100
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
              <div
                className="h-full bg-teal-500 transition-all"
                style={{
                  width: `${activeNeg ? activeNeg.flexibilityRemaining : profile.flexibility}%`,
                }}
              />
            </div>
            <div className="text-[11px] text-slate-400 pt-1">
              Simulation Impact Focus: <span className="text-slate-200">{KPI_META[profile.primaryKpiFocus].label}</span> &{' '}
              <span className="text-slate-200">{KPI_META[profile.secondaryKpiFocus].label}</span>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
              Negotiation Objectives
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-300">
              {profile.objectives.map((obj) => (
                <li key={obj} className="flex items-start gap-2">
                  <TrendingUp className="w-3.5 h-3.5 text-teal-400 shrink-0 mt-0.5" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
              Hard Constraints
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-300">
              {profile.constraints.map((c) => (
                <li key={c} className="flex items-start gap-2">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
              Preferred Concessions
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-400">
              {profile.preferences.map((pref) => (
                <li key={pref}>• {pref}</li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Right: Negotiation Room */}
        <section className="lg:col-span-8 rounded-xl bg-[#0D1526] border border-slate-800/80 p-5 flex flex-col space-y-5">
          {!activeNeg ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center space-y-4">
              <Handshake className="w-10 h-10 text-blue-400" />
              <div className="space-y-1 max-w-md">
                <h2 className="text-lg font-semibold text-white">
                  Open Negotiation Room with {profile.name}
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {profile.openingPosition}
                </p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleStartRoom(selectedCategory)}
                className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white flex items-center gap-2 disabled:opacity-60"
              >
                <Handshake className="w-4 h-4" />
                <span>{loading ? 'Convening Room...' : 'Convene Negotiation Session'}</span>
              </button>
            </div>
          ) : (
            <>
              {/* Progress & Counteroffer Bar */}
              <div className="p-4 rounded-lg bg-[#111B30] border border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="text-slate-400">Current Stance: </span>
                    <span className="font-semibold text-white">{activeNeg.currentStance}</span>
                  </div>
                  <div className="font-mono tabular-nums text-blue-300 font-semibold">
                    Alignment Progress: {activeNeg.progressScore}%
                  </div>
                </div>
                <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      activeNeg.status === 'rejected'
                        ? 'bg-red-500'
                        : activeNeg.progressScore >= 70
                        ? 'bg-teal-500'
                        : 'bg-blue-500'
                    }`}
                    style={{ width: `${activeNeg.progressScore}%` }}
                  />
                </div>
                {activeNeg.latestCounteroffer && (
                  <div className="text-xs text-amber-200 bg-amber-950/30 border border-amber-500/30 rounded-lg px-3 py-2">
                    <span className="font-semibold">Latest Counteroffer: </span>
                    {activeNeg.latestCounteroffer}
                  </div>
                )}
              </div>

              {/* Conversation Transcript */}
              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                {activeNeg.messages.map((msg) => {
                  const isCeo = msg.sender === 'ceo';
                  const isSystem = msg.sender === 'system';
                  return (
                    <div
                      key={msg.id}
                      className={`p-3.5 rounded-lg border text-xs space-y-1.5 ${
                        isSystem
                          ? 'bg-slate-900/90 border-slate-700 text-slate-200'
                          : isCeo
                          ? 'bg-blue-950/30 border-blue-500/30 ml-6'
                          : 'bg-[#111B30] border-slate-800 mr-6'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-semibold text-slate-200">
                          {isCeo
                            ? `${session.ceoName} (CEO)`
                            : isSystem
                            ? 'DealMaster Ledger'
                            : profile.name}
                        </span>
                        <span>
                          {msg.source === 'gemini'
                            ? 'Gemini AI'
                            : msg.source === 'demo_fallback'
                            ? 'Demo Fallback'
                            : msg.source === 'user_input'
                            ? 'Proposal / Statement'
                            : 'System'}
                        </span>
                      </div>
                      <p className="text-sm text-slate-100 leading-relaxed">{msg.content}</p>
                      {msg.proposal && (
                        <div className="pt-2 border-t border-slate-800/80 text-[11px] text-blue-200">
                          Structured Offer: {msg.proposal.headline} · {msg.proposal.financialCommitment} commitment · {msg.proposal.timelineWeeks}w horizon · {msg.proposal.concessionLevel} concession
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Active Composer OR Final Summary */}
              {activeNeg.status === 'active' ? (
                <div className="space-y-4 pt-2 border-t border-slate-800">
                  <form onSubmit={handleSendTurn} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeProposal}
                          onChange={(e) => setIncludeProposal(e.target.checked)}
                          className="rounded border-slate-600 bg-slate-900 text-blue-500"
                        />
                        <span>Attach Formal Term Proposal / Counteroffer</span>
                      </label>
                    </div>

                    {includeProposal && (
                      <div className="p-4 rounded-lg bg-[#0A1020] border border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="sm:col-span-2">
                          <label className="block text-slate-400 mb-1" htmlFor="prop-headline">
                            Proposal Headline
                          </label>
                          <input
                            id="prop-headline"
                            type="text"
                            value={propHeadline}
                            onChange={(e) => setPropHeadline(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-400 mb-1" htmlFor="prop-fin">
                            Financial Commitment
                          </label>
                          <select
                            id="prop-fin"
                            value={propFinance}
                            onChange={(e) =>
                              setPropFinance(e.target.value as typeof propFinance)
                            }
                            className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
                          >
                            <option value="conservative">Conservative</option>
                            <option value="balanced">Balanced</option>
                            <option value="aggressive">Aggressive</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-slate-400 mb-1" htmlFor="prop-conc">
                            Concession Posture
                          </label>
                          <select
                            id="prop-conc"
                            value={propConcession}
                            onChange={(e) =>
                              setPropConcession(e.target.value as typeof propConcession)
                            }
                            className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
                          >
                            <option value="firm">Firm</option>
                            <option value="moderate">Moderate</option>
                            <option value="generous">Generous</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-slate-400 mb-1" htmlFor="prop-weeks">
                            Milestone Horizon (Weeks)
                          </label>
                          <input
                            id="prop-weeks"
                            type="number"
                            min={2}
                            max={52}
                            value={propTimeline}
                            onChange={(e) => setPropTimeline(Number(e.target.value))}
                            className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-400 mb-1" htmlFor="prop-gov">
                            Governance Safeguard
                          </label>
                          <input
                            id="prop-gov"
                            type="text"
                            value={propGuarantee}
                            onChange={(e) => setPropGuarantee(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={messageInput}
                        onChange={(e) => setMessageInput(e.target.value)}
                        placeholder={`Address ${profile.name}'s objectives or propose concrete terms...`}
                        className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white focus:outline-none focus:border-blue-500"
                      />
                      <button
                        type="submit"
                        disabled={loading}
                        className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-60"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{loading ? 'Negotiating...' : 'Send Offer'}</span>
                      </button>
                    </div>
                  </form>

                  {/* Conclude / Accept / Reject Controls */}
                  <div className="p-3.5 rounded-lg bg-[#0A1020] border border-slate-800 space-y-3">
                    <div className="text-xs font-medium text-slate-300">
                      Close Negotiation & Propagate Impact to {session.company.companyName}
                    </div>
                    <input
                      type="text"
                      value={closureTerms}
                      onChange={(e) => setClosureTerms(e.target.value)}
                      placeholder="Final agreed covenant or summary terms (optional)..."
                      className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-xs text-white"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleConclude('accepted')}
                        className="px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Accept Agreement</span>
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleConclude('partial')}
                        className="px-3.5 py-2 rounded-lg bg-amber-600/80 hover:bg-amber-600 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Sign Interim Compact</span>
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleConclude('rejected')}
                        className="px-3.5 py-2 rounded-lg bg-red-600/80 hover:bg-red-600 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject & Walk Away</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                activeNeg.outcome && (
                  <div className="p-4 rounded-xl bg-[#111B30] border border-teal-500/30 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs text-teal-300 font-semibold uppercase tracking-wider">
                          Final Agreement Summary & AI Evaluation
                        </div>
                        <div className="text-sm font-semibold text-white mt-0.5">
                          {activeNeg.outcome.summary}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-mono tabular-nums font-bold text-white">
                          {activeNeg.outcome.evaluation.overallScore}/100
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {activeNeg.outcome.evaluation.source === 'gemini'
                            ? 'Gemini Evaluation'
                            : 'Deterministic Evaluation'}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                      {[
                        ['Clarity', activeNeg.outcome.evaluation.persuasiveClarity],
                        ['Leverage', activeNeg.outcome.evaluation.strategicLeverage],
                        ['Discipline', activeNeg.outcome.evaluation.concessionDiscipline],
                        ['Trust', activeNeg.outcome.evaluation.empathyAndTrust],
                        ['Value', activeNeg.outcome.evaluation.valueCreation],
                        ['Risk Control', activeNeg.outcome.evaluation.riskControl],
                      ].map(([label, score]) => (
                        <div
                          key={String(label)}
                          className="p-2.5 rounded-lg bg-[#0A1020] border border-slate-800 flex items-center justify-between"
                        >
                          <span className="text-slate-400">{label}</span>
                          <span className="font-mono tabular-nums font-semibold text-white">
                            {score}
                          </span>
                        </div>
                      ))}
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      {activeNeg.outcome.evaluation.executiveFeedback}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800 text-xs">
                      <span className="text-teal-300">
                        Applied to live CEO 72 simulation ({activeNeg.outcome.status})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleStartRoom(selectedCategory)}
                        className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium"
                      >
                        Start New Round
                      </button>
                    </div>
                  </div>
                )
              )}

              {errorMsg && <p className="text-xs text-red-400">{errorMsg}</p>}
            </>
          )}
        </section>
      </div>
    </div>
  );
};

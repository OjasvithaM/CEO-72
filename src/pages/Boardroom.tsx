import React, { useState } from 'react';
import { MessageSquare, Send, ShieldAlert } from 'lucide-react';
import { askBoardroomStakeholder } from '../services/aiService';
import {
  BoardroomMessage,
  SimulationSession,
  StakeholderId,
} from '../types/simulation';

interface BoardroomProps {
  session: SimulationSession;
  geminiConfigured: boolean;
  forceDemoAI: boolean;
  onAddMessages: (messages: BoardroomMessage[]) => void;
}

const SUGGESTED_PROMPTS: Record<StakeholderId, string[]> = {
  investor: [
    'What EBITDA payback timeline do you require if we phase automation?',
    'What is your biggest concern with our current financial trajectory?',
    'Challenge my plan: where could capital allocation go wrong?',
  ],
  employee: [
    'What safeguards would earn store associates’ trust during AI rollout?',
    'How are warehouse teams reacting to recent automation pressures?',
    'If we fund reskilling, what role transitions matter most?',
  ],
  customer: [
    'Where does checkout automation risk harming shopper trust?',
    'What privacy guardrails do Indian shoppers expect right now?',
    'How do we balance speed with warm human service?',
  ],
  operations: [
    'Can our legacy ERP handle a rapid 320-store rollout?',
    'Where is the sharpest supply-chain bottleneck across our 14 hubs?',
    'What realistic sequencing do you recommend for Stage 1 and 2?',
  ],
};

export const Boardroom: React.FC<BoardroomProps> = ({
  session,
  geminiConfigured,
  forceDemoAI,
  onAddMessages,
}) => {
  const [selectedId, setSelectedId] = useState<StakeholderId>('investor');
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [formError, setFormError] = useState('');

  const activeStakeholder = session.stakeholders[selectedId];
  const stakeholderMessages = session.history.boardroomLogs.filter(
    (m) => m.stakeholderId === selectedId
  );

  const handleSendMessage = async (textToSend?: string) => {
    const message = (textToSend ?? inputText).trim();
    if (!message) {
      setFormError('Enter a question or challenge for this stakeholder before sending.');
      return;
    }
    setFormError('');
    if (!textToSend) setInputText('');

    const ceoMsg: BoardroomMessage = {
      id: `msg-ceo-${Date.now()}`,
      stakeholderId: selectedId,
      sender: 'ceo',
      content: message,
      timestampHour: session.company.hoursElapsed,
      createdAt: new Date().toISOString(),
      source: 'ceo_input',
    };

    setIsSending(true);
    const aiReply = await askBoardroomStakeholder({
      session,
      stakeholderId: selectedId,
      userMessage: message,
      conversationHistory: stakeholderMessages,
      forceDemoMode: forceDemoAI,
    });

    const replyMsg: BoardroomMessage = {
      id: `msg-st-${Date.now() + 1}`,
      stakeholderId: selectedId,
      sender: 'stakeholder',
      content: aiReply.reply,
      timestampHour: session.company.hoursElapsed,
      createdAt: new Date().toISOString(),
      source: aiReply.source,
      stanceSnapshot: aiReply.stanceSummary,
      keyRiskHighlighted: aiReply.keyRiskHighlighted,
    };

    onAddMessages([ceoMsg, replyMsg]);
    setIsSending(false);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-slate-400">
            Stage {session.company.stage} · Hour {session.company.hoursElapsed} ·{' '}
            {geminiConfigured && !forceDemoAI
              ? 'Gemini AI Stakeholder Mode Active'
              : 'Local Demo Fallback Active (Deterministic Context Engine)'}
          </div>
          <h1 className="text-2xl font-semibold text-white">AI Executive Boardroom</h1>
          <p className="text-sm text-slate-300 max-w-3xl">
            Consult, challenge, and test assumptions with four context-aware stakeholders whose opinions reflect your recorded decisions and BharatNext Retail’s live KPIs.
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Four Stakeholder Profile Panels */}
        <aside className="lg:col-span-5 space-y-3" aria-label="Boardroom stakeholders">
          {(Object.keys(session.stakeholders) as StakeholderId[]).map((id) => {
            const s = session.stakeholders[id];
            const isSelected = id === selectedId;
            const trustDelta = s.trustLevel - s.previousTrustLevel;
            const stanceColor =
              s.stance === 'supportive'
                ? 'text-teal-400'
                : s.stance === 'cautious'
                ? 'text-amber-400'
                : 'text-red-400';

            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setSelectedId(id);
                  setFormError('');
                }}
                aria-pressed={isSelected}
                className={`w-full text-left rounded-xl p-4 border transition-colors ${
                  isSelected
                    ? 'bg-[#121D35] border-blue-500/60'
                    : 'bg-[#0D1526] border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <img
                    src={s.avatarUrl}
                    alt={`${s.name}, ${s.role}`}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-lg object-cover border border-slate-700 shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">
                          {s.name}
                        </div>
                        <div className="text-xs text-slate-400 truncate">
                          {s.role} · {s.organisation}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono tabular-nums text-sm font-semibold text-white">
                          {s.trustLevel}/100
                        </div>
                        <div className={`text-[11px] capitalize ${stanceColor}`}>
                          {s.stance}
                          {trustDelta !== 0 && (
                            <span className="font-mono ml-1">
                              ({trustDelta > 0 ? `+${trustDelta}` : trustDelta})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="h-1 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          s.trustLevel >= 65
                            ? 'bg-teal-500'
                            : s.trustLevel >= 48
                            ? 'bg-amber-500'
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${s.trustLevel}%` }}
                      />
                    </div>

                    <p className="text-xs text-slate-300 line-clamp-2">
                      “{s.latestStatement}”
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Conversation & Briefing Workspace */}
        <section className="lg:col-span-7 rounded-xl bg-[#0D1526] border border-slate-800/80 flex flex-col min-h-[580px]">
          {/* Selected Stakeholder Context Header */}
          <div className="p-5 border-b border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src={activeStakeholder.avatarUrl}
                  alt={activeStakeholder.name}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-lg object-cover border border-slate-700"
                />
                <div>
                  <h2 className="text-base font-semibold text-white">
                    {activeStakeholder.name} — {activeStakeholder.role}
                  </h2>
                  <div className="text-xs text-slate-400">
                    {activeStakeholder.currentPosition}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs text-slate-400">Trust Index</div>
                <div className="text-lg font-mono tabular-nums font-semibold text-white">
                  {activeStakeholder.trustLevel}/100
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/70 text-xs">
              <div>
                <span className="text-slate-400">Primary Concern: </span>
                <span className="text-slate-200">{activeStakeholder.mainConcern}</span>
              </div>
              <div>
                <span className="text-slate-400">Top Priorities: </span>
                <span className="text-slate-200">
                  {activeStakeholder.priorities.slice(0, 2).join(' · ')}
                </span>
              </div>
            </div>
          </div>

          {/* Transcript Feed */}
          <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[380px]">
            {/* Initial baseline statement */}
            <div className="p-3.5 rounded-lg bg-[#111B30] border border-slate-800/80 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-medium text-slate-200">
                  {activeStakeholder.name} · Current Position
                </span>
                <span className="font-mono tabular-nums">
                  Hr {session.company.hoursElapsed}
                </span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">
                {activeStakeholder.latestStatement}
              </p>
            </div>

            {stakeholderMessages.length === 0 ? (
              <div className="py-6 text-center space-y-2">
                <MessageSquare className="w-5 h-5 text-slate-500 mx-auto" />
                <p className="text-xs text-slate-400">
                  Ask {activeStakeholder.name} for risk analysis, challenge their assumptions, or test how they view your strategy.
                </p>
              </div>
            ) : (
              stakeholderMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-3.5 rounded-lg border space-y-1.5 ${
                    msg.sender === 'ceo'
                      ? 'bg-blue-950/30 border-blue-500/30 ml-8'
                      : 'bg-[#111B30] border-slate-800 mr-8'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="font-medium text-slate-200">
                      {msg.sender === 'ceo' ? `${session.ceoName} (CEO)` : activeStakeholder.name}
                    </span>
                    <div className="flex items-center gap-2">
                      {msg.sender === 'stakeholder' && (
                        <span>
                          {msg.source === 'gemini' ? 'Gemini AI' : 'Local Demo Fallback'}
                        </span>
                      )}
                      <span className="font-mono tabular-nums">Hr {msg.timestampHour}</span>
                    </div>
                  </div>
                  <p className="text-sm text-slate-100 leading-relaxed">{msg.content}</p>
                  {msg.keyRiskHighlighted && (
                    <div className="pt-1 flex items-center gap-1.5 text-xs text-amber-300">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      <span>Flagged Risk: {msg.keyRiskHighlighted}</span>
                    </div>
                  )}
                </div>
              ))
            )}

            {isSending && (
              <div className="p-3.5 rounded-lg bg-[#111B30] border border-slate-800 mr-8 text-xs text-slate-400">
                {activeStakeholder.name} is reviewing current company metrics...
              </div>
            )}
          </div>

          {/* Suggested Prompts & Input Form */}
          <div className="p-4 border-t border-slate-800/80 space-y-3 bg-[#0A1020] rounded-b-xl">
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_PROMPTS[selectedId].map((promptText) => (
                <button
                  key={promptText}
                  type="button"
                  disabled={isSending}
                  onClick={() => handleSendMessage(promptText)}
                  className="text-left text-xs px-3 py-1.5 rounded-md bg-[#111B30] hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors disabled:opacity-50"
                >
                  {promptText}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="space-y-1.5"
            >
              <div className="flex gap-2">
                <label htmlFor="boardroom-message-input" className="sr-only">
                  Ask {activeStakeholder.name}
                </label>
                <input
                  id="boardroom-message-input"
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={`Ask ${activeStakeholder.name} about strategy, trade-offs, or risk...`}
                  className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  disabled={isSending}
                  className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>Ask</span>
                </button>
              </div>
              {formError && <p className="text-xs text-red-400">{formError}</p>}
            </form>
          </div>
        </section>
      </div>
    </div>
  );
};

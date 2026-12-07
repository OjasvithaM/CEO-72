import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, X } from 'lucide-react';
import { AppSettings, BackendCapabilities } from '../../services/databaseService';
import { SimulationSession } from '../../types/simulation';

interface ConfirmResetModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmResetModal: React.FC<ConfirmResetModalProps> = ({
  open,
  onCancel,
  onConfirm,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
    >
      <div className="w-full max-w-md rounded-xl bg-[#0D1526] border border-slate-800 p-6 space-y-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <h2 id="reset-modal-title" className="text-lg font-semibold text-white">
              Reset BharatNext Retail Simulation?
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              This clears all recorded decisions, triggered crisis events, Butterfly Effect traces, and boardroom transcripts, restoring Hour 72 baseline conditions.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-red-600 hover:bg-red-500 flex items-center gap-2 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Confirm Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface NotificationsDrawerProps {
  open: boolean;
  session: SimulationSession;
  onClose: () => void;
  onGoToCrisis: () => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  open,
  session,
  onClose,
  onGoToCrisis,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-label="Simulation notifications"
    >
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative w-full max-w-md bg-[#0D1526] border-l border-slate-800 h-full flex flex-col z-10">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Executive Bulletins</h2>
            <p className="text-xs text-slate-400">
              Live developments across BharatNext Retail
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {session.history.newsFeed.length === 0 ? (
            <p className="text-sm text-slate-400">No executive bulletins recorded yet.</p>
          ) : (
            session.history.newsFeed.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-lg bg-[#111B30] border border-slate-800/80 space-y-1.5"
              >
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="font-mono tabular-nums text-blue-300">
                    Hr {item.hour}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{item.source}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      item.tone === 'critical'
                        ? 'text-red-400'
                        : item.tone === 'warning'
                        ? 'text-amber-400'
                        : item.tone === 'positive'
                        ? 'text-teal-400'
                        : 'text-slate-300'
                    }
                  >
                    {item.tone}
                  </span>
                </div>
                <div className="text-sm font-medium text-white">{item.headline}</div>
                <p className="text-xs text-slate-300 leading-relaxed">{item.summary}</p>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={() => {
              onClose();
              onGoToCrisis();
            }}
            className="px-4 py-2 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white whitespace-nowrap"
          >
            Open Crisis Room
          </button>
        </div>
      </div>
    </div>
  );
};

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  capabilities: BackendCapabilities;
  session: SimulationSession;
  onClose: () => void;
  onSaveSettings: (next: AppSettings) => void;
  onRequestReset: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  capabilities,
  session,
  onClose,
  onSaveSettings,
  onRequestReset,
}) => {
  const [ceoName, setCeoName] = useState(settings.ceoName);
  const [forceDemoAI, setForceDemoAI] = useState(settings.forceDemoAI);
  const [validationError, setValidationError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = ceoName.trim();
    if (trimmed.length < 2) {
      setValidationError('CEO name must contain at least 2 characters.');
      return;
    }
    setValidationError('');
    onSaveSettings({ ceoName: trimmed, forceDemoAI });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl bg-[#0D1526] border border-slate-800 p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="settings-modal-title" className="text-lg font-semibold text-white">
              CEO Profile & System Configuration
            </h2>
            <p className="text-xs text-slate-400">
              Manage executive identity, AI response mode, and persistence status
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="ceo-name-input" className="block text-xs font-medium text-slate-300">
              Executive Name (BharatNext Retail CEO)
            </label>
            <input
              id="ceo-name-input"
              type="text"
              value={ceoName}
              onChange={(e) => setCeoName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white focus:outline-none focus:border-blue-500"
              placeholder="Enter executive name"
            />
            {validationError && (
              <p className="text-xs text-red-400">{validationError}</p>
            )}
          </div>

          <div className="p-4 rounded-lg bg-[#111B30] border border-slate-800 space-y-3">
            <div className="text-xs font-semibold text-slate-200">
              Runtime Integration Status
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <div className="text-slate-400">Gemini AI Service</div>
                <div className="flex items-center gap-1.5 font-medium text-slate-200">
                  <CheckCircle2
                    className={`w-3.5 h-3.5 ${
                      capabilities.geminiConfigured && !forceDemoAI
                        ? 'text-teal-400'
                        : 'text-amber-400'
                    }`}
                  />
                  <span>
                    {forceDemoAI
                      ? 'Demo Fallback Forced'
                      : capabilities.geminiConfigured
                      ? 'Server Connected'
                      : 'Unavailable (Demo Fallback Active)'}
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-slate-400">Session Persistence</div>
                <div className="flex items-center gap-1.5 font-medium text-slate-200">
                  <CheckCircle2
                    className={`w-3.5 h-3.5 ${
                      capabilities.supabaseConfigured ? 'text-teal-400' : 'text-amber-400'
                    }`}
                  />
                  <span>
                    {capabilities.supabaseConfigured
                      ? 'Supabase PostgreSQL'
                      : capabilities.persistenceMode === 'server_local_store'
                      ? 'Server Store + Local Persistence'
                      : 'Local Demo Persistence (Browser)'}
                  </span>
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2.5 pt-2 border-t border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={forceDemoAI}
                onChange={(e) => setForceDemoAI(e.target.checked)}
                className="rounded border-slate-600 bg-slate-900 text-blue-500 focus:ring-blue-500"
              />
              <span className="text-xs text-slate-300">
                Use deterministic Local Demo AI responses (instant offline boardroom demo)
              </span>
            </label>
          </div>

          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Session ID: {session.id}</span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestReset();
              }}
              className="text-red-400 hover:text-red-300 font-medium"
            >
              Reset Scenario
            </button>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white bg-slate-900 border border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-500"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

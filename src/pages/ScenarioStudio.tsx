import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Copy,
  Eye,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Save,
  Search,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  deleteDraftScenario,
  duplicateScenario,
  fetchScenarios,
  fetchTeacherRoster,
  generateScenarioWithAI,
  regenerateScenarioSection,
  saveScenario,
  shareScenarioWithUser,
} from '../services/ecosystemService';
import {
  AuthUser,
  CustomScenario,
  IndustrySector,
  ScenarioDifficulty,
} from '../types/simulation';

interface ScenarioStudioProps {
  currentUser: AuthUser | null;
  activeScenarioId?: string;
  onLaunchScenario: (scenario: CustomScenario) => void;
  onRequestAuth: () => void;
}

const INDUSTRIES: IndustrySector[] = [
  'Technology',
  'Healthcare',
  'Banking & Finance',
  'Manufacturing',
  'E-commerce',
  'Transportation',
  'Energy',
  'Telecom',
  'Retail & Consumer',
];

export const ScenarioStudio: React.FC<ScenarioStudioProps> = ({
  currentUser,
  activeScenarioId,
  onLaunchScenario,
  onRequestAuth,
}) => {
  const [tab, setTab] = useState<'library' | 'editor' | 'preview'>('library');
  const [scenarios, setScenarios] = useState<CustomScenario[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [industryFilter, setIndustryFilter] = useState<string>('ALL');
  const [regionFilter, setRegionFilter] = useState<string>('ALL');

  // AI Generator inputs
  const [aiPrompt, setAiPrompt] = useState(
    'A tier-1 Indian fintech bank faces a sudden RBI digital lending audit and core payment switch outage 72 hours before quarterly results.'
  );
  const [aiIndustry, setAiIndustry] = useState<IndustrySector>('Banking & Finance');
  const [aiRegion, setAiRegion] = useState<'India' | 'International'>('India');
  const [aiDifficulty, setAiDifficulty] = useState<ScenarioDifficulty>('elevated');

  // Selected / Draft scenario in editor or preview
  const [editingScenario, setEditingScenario] = useState<CustomScenario | null>(null);
  const [previewScenario, setPreviewScenario] = useState<CustomScenario | null>(null);
  const [shareTargetUserId, setShareTargetUserId] = useState('');
  const [rosterUsers, setRosterUsers] = useState<AuthUser[]>([]);

  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const canAuthor = currentUser?.role === 'teacher' || currentUser?.role === 'admin';

  const refreshLibrary = async () => {
    const list = await fetchScenarios();
    setScenarios(list);
    if (!previewScenario && list.length > 0) {
      setPreviewScenario(list[0]);
    }
  };

  useEffect(() => {
    refreshLibrary();
  }, [currentUser?.id]);

  useEffect(() => {
    if (canAuthor) {
      fetchTeacherRoster().then((r) => {
        if (r.ok) {
          setRosterUsers([...r.students, ...r.educators].filter((u) => u.id !== currentUser?.id));
        }
      });
    }
  }, [canAuthor, currentUser?.id]);

  const filteredScenarios = useMemo(() => {
    return scenarios.filter((sc) => {
      const matchesIndustry = industryFilter === 'ALL' || sc.industry === industryFilter;
      const matchesRegion = regionFilter === 'ALL' || sc.region === regionFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        sc.title.toLowerCase().includes(q) ||
        sc.companyName.toLowerCase().includes(q) ||
        sc.industry.toLowerCase().includes(q);
      return matchesIndustry && matchesRegion && matchesQuery;
    });
  }, [scenarios, industryFilter, regionFilter, searchQuery]);

  const handleGenerateAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAuthor) {
      onRequestAuth();
      return;
    }
    setErrorMessage('');
    setStatusMessage('');
    setLoading(true);
    const res = await generateScenarioWithAI({
      prompt: aiPrompt,
      industry: aiIndustry,
      region: aiRegion,
      difficulty: aiDifficulty,
    });
    setLoading(false);
    if (!res.ok || !res.scenario) {
      setErrorMessage(res.error || 'AI scenario generation failed.');
      return;
    }
    setEditingScenario(res.scenario);
    setStatusMessage(`Generated "${res.scenario.title}" via Gemini Scenario Studio AI.`);
    await refreshLibrary();
  };

  const handleRegenerateSection = async (
    section: 'background' | 'unexpectedDevelopments' | 'learningObjectives'
  ) => {
    if (!editingScenario) return;
    setErrorMessage('');
    setLoading(true);
    const res = await regenerateScenarioSection({
      scenarioId: editingScenario.id,
      section,
    });
    setLoading(false);
    if (!res.ok || !res.scenario) {
      setErrorMessage(res.error || 'Could not regenerate section.');
      return;
    }
    setEditingScenario(res.scenario);
    setStatusMessage(`Regenerated ${section} cohesively with Gemini.`);
    await refreshLibrary();
  };

  const handleSaveDraft = async (publish: boolean) => {
    if (!editingScenario) return;
    setErrorMessage('');
    setStatusMessage('');
    setLoading(true);
    const payload: CustomScenario = {
      ...editingScenario,
      status: publish ? 'published' : 'draft',
    };
    const res = await saveScenario(payload);
    setLoading(false);
    if (!res.ok || !res.scenario) {
      setErrorMessage(res.error || 'Failed to save scenario.');
      return;
    }
    setEditingScenario(res.scenario);
    setStatusMessage(publish ? 'Scenario published to library!' : 'Draft saved.');
    await refreshLibrary();
  };

  const handleDuplicate = async (scenarioId: string) => {
    if (!canAuthor) {
      onRequestAuth();
      return;
    }
    setLoading(true);
    const res = await duplicateScenario(scenarioId);
    setLoading(false);
    if (!res.ok || !res.scenario) {
      setErrorMessage(res.error || 'Duplicate failed.');
      return;
    }
    setEditingScenario(res.scenario);
    setTab('editor');
    setStatusMessage('Scenario duplicated into editable draft.');
    await refreshLibrary();
  };

  const handleDeleteDraft = async (scenarioId: string) => {
    setErrorMessage('');
    const res = await deleteDraftScenario(scenarioId);
    if (!res.ok) {
      setErrorMessage(res.error || 'Delete failed.');
      return;
    }
    if (editingScenario?.id === scenarioId) setEditingScenario(null);
    setStatusMessage('Unpublished draft deleted.');
    await refreshLibrary();
  };

  const handleShare = async (scenarioId: string) => {
    if (!shareTargetUserId) return;
    const res = await shareScenarioWithUser(scenarioId, shareTargetUserId);
    if (!res.ok) {
      setErrorMessage(res.error || 'Share failed.');
      return;
    }
    setStatusMessage('Scenario shared with authorized user.');
    await refreshLibrary();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-slate-400">
            Scenario Studio · Multi-Industry Crisis Authoring & Execution Library
          </div>
          <h1 className="text-2xl font-semibold text-white">
            Scenario Studio & Case Library
          </h1>
          <p className="text-sm text-slate-300 max-w-3xl">
            Browse Indian & international crisis cases, generate bespoke 72-hour corporate scenarios with Gemini AI, edit decisions and stakeholders, and launch any case directly inside the live CEO 72 engine.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {(['library', 'editor', 'preview'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border capitalize whitespace-nowrap ${
                tab === t
                  ? 'bg-blue-600 border-blue-500 text-white'
                  : 'bg-[#111B30] border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              {t === 'library' ? 'Scenario Library' : t === 'editor' ? 'AI Creator & Editor' : 'Scenario Preview'}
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

      {/* TAB 1: SCENARIO LIBRARY */}
      {tab === 'library' && (
        <div className="space-y-5">
          {/* Search & Filters */}
          <div className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search company, crisis title, or industry..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-xs text-white"
              />
            </div>
            <select
              aria-label="Filter by industry"
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-xs text-white"
            >
              <option value="ALL">All Industries</option>
              {INDUSTRIES.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by region"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-xs text-white"
            >
              <option value="ALL">India & International</option>
              <option value="India">India Context</option>
              <option value="International">International Context</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredScenarios.map((sc) => {
              const isActive = (activeScenarioId ?? 'bharatnext-retail') === sc.id;
              return (
                <div
                  key={sc.id}
                  className={`rounded-xl bg-[#0D1526] border p-5 flex flex-col justify-between space-y-4 ${
                    isActive ? 'border-blue-500/60' : 'border-slate-800/80'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>
                        {sc.industry} · {sc.region}
                      </span>
                      <span
                        className={`font-medium capitalize ${
                          sc.status === 'published' ? 'text-teal-400' : 'text-amber-300'
                        }`}
                      >
                        {sc.status}
                      </span>
                    </div>
                    <h2 className="text-base font-semibold text-white">{sc.title}</h2>
                    <div className="text-xs text-slate-400">
                      {sc.companyName} · {sc.headquarters} · {sc.difficulty}
                    </div>
                    <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed">
                      {sc.initialSituation}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-3 border-t border-slate-800/80">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onLaunchScenario(sc)}
                        className="flex-1 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>{isActive ? 'Relaunch Active' : 'Launch in CEO 72'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewScenario(sc);
                          setTab('preview');
                        }}
                        className="px-3 py-2 rounded-lg bg-[#111B30] hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>
                    </div>

                    {canAuthor && (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => handleDuplicate(sc.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Duplicate</span>
                        </button>
                        {!sc.isSystemBuiltIn && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingScenario(sc);
                              setTab('editor');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300"
                          >
                            Edit
                          </button>
                        )}
                        {!sc.isSystemBuiltIn && sc.status === 'draft' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteDraft(sc.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-red-950/30 hover:bg-red-900/40 border border-red-500/30 text-red-300 flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete Draft</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: AI CREATOR & EDITOR */}
      {tab === 'editor' && (
        <div className="space-y-6">
          {!canAuthor ? (
            <div className="rounded-xl bg-[#0D1526] border border-slate-800 p-8 text-center space-y-4">
              <Lock className="w-8 h-8 text-amber-400 mx-auto" />
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-white">
                  Educator or Administrator Access Required
                </h2>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Creating, editing, publishing, and sharing scenarios is enforced by backend RBAC. Sign in with a Teacher or Administrator account to author scenarios.
                </p>
              </div>
              <button
                type="button"
                onClick={onRequestAuth}
                className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white"
              >
                Sign In / Switch Role
              </button>
            </div>
          ) : (
            <>
              {/* AI Scenario Generator Form */}
              <form
                onSubmit={handleGenerateAI}
                className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-6 space-y-4"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Sparkles className="w-4 h-4 text-blue-400" />
                  <span>Generate Full 72-Hour Crisis Scenario with Gemini AI</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-400 mb-1" htmlFor="gen-ind">
                      Industry Sector
                    </label>
                    <select
                      id="gen-ind"
                      value={aiIndustry}
                      onChange={(e) => setAiIndustry(e.target.value as IndustrySector)}
                      className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
                    >
                      {INDUSTRIES.map((i) => (
                        <option key={i} value={i}>
                          {i}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1" htmlFor="gen-reg">
                      Market Context
                    </label>
                    <select
                      id="gen-reg"
                      value={aiRegion}
                      onChange={(e) =>
                        setAiRegion(e.target.value as 'India' | 'International')
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
                    >
                      <option value="India">India</option>
                      <option value="International">International</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1" htmlFor="gen-diff">
                      Difficulty
                    </label>
                    <select
                      id="gen-diff"
                      value={aiDifficulty}
                      onChange={(e) =>
                        setAiDifficulty(e.target.value as ScenarioDifficulty)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
                    >
                      <option value="standard">Standard</option>
                      <option value="elevated">Elevated</option>
                      <option value="executive">Executive</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1" htmlFor="gen-prompt">
                    Crisis Premise & Strategic Tensions
                  </label>
                  <textarea
                    id="gen-prompt"
                    rows={3}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
                    placeholder="Describe the company, crisis catalyst, and stakeholder tensions..."
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white flex items-center gap-2 disabled:opacity-60"
                  >
                    <Plus className="w-4 h-4" />
                    <span>
                      {loading ? 'Generating Coherent 72h Scenario...' : 'Generate Complete Scenario'}
                    </span>
                  </button>
                </div>
              </form>

              {/* Structured Editor for Active Draft */}
              {editingScenario && (
                <div className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                    <div>
                      <div className="text-xs text-slate-400">
                        Editing Draft · Version {editingScenario.versions.length} · Status:{' '}
                        <span className="capitalize text-amber-300">{editingScenario.status}</span>
                      </div>
                      <h2 className="text-lg font-semibold text-white">
                        {editingScenario.title}
                      </h2>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleSaveDraft(false)}
                        className="px-3.5 py-2 rounded-lg bg-[#111B30] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Draft</span>
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleSaveDraft(true)}
                        className="px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-xs font-medium text-white flex items-center gap-1.5"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Publish to Library</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onLaunchScenario(editingScenario)}
                        className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white flex items-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Launch Simulation</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-slate-400 mb-1">Scenario Title</label>
                      <input
                        type="text"
                        value={editingScenario.title}
                        onChange={(e) =>
                          setEditingScenario({ ...editingScenario, title: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Company Name</label>
                      <input
                        type="text"
                        value={editingScenario.companyName}
                        onChange={(e) =>
                          setEditingScenario({ ...editingScenario, companyName: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <label className="text-slate-300 font-medium">
                        Company Background & Initial Crisis Situation
                      </label>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleRegenerateSection('background')}
                        className="text-blue-400 hover:text-blue-300 flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Regenerate Background with AI</span>
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={editingScenario.companyBackground}
                      onChange={(e) =>
                        setEditingScenario({
                          ...editingScenario,
                          companyBackground: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
                    />
                    <textarea
                      rows={2}
                      value={editingScenario.initialSituation}
                      onChange={(e) =>
                        setEditingScenario({
                          ...editingScenario,
                          initialSituation: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-lg bg-[#0A1020] border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-200">Unexpected Developments</span>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => handleRegenerateSection('unexpectedDevelopments')}
                          className="text-blue-400 hover:text-blue-300 flex items-center gap-1"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Regenerate</span>
                        </button>
                      </div>
                      <ul className="space-y-1 text-slate-300">
                        {editingScenario.unexpectedDevelopments.map((item, idx) => (
                          <li key={idx}>• {item}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 rounded-lg bg-[#0A1020] border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-200">Learning Objectives</span>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => handleRegenerateSection('learningObjectives')}
                          className="text-blue-400 hover:text-blue-300 flex items-center gap-1"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Regenerate</span>
                        </button>
                      </div>
                      <ul className="space-y-1 text-slate-300">
                        {editingScenario.learningObjectives.map((item, idx) => (
                          <li key={idx}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Share Control */}
                  {rosterUsers.length > 0 && (
                    <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center gap-2 text-xs">
                      <Share2 className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-300">Share with Authorized User:</span>
                      <select
                        value={shareTargetUserId}
                        onChange={(e) => setShareTargetUserId(e.target.value)}
                        className="px-3 py-1.5 rounded-lg bg-[#060B18] border border-slate-700 text-white"
                      >
                        <option value="">Select user...</option>
                        {rosterUsers.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name} ({u.role})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleShare(editingScenario.id)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
                      >
                        Share Access
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 3: PREVIEW */}
      {tab === 'preview' && previewScenario && (
        <div className="rounded-xl bg-[#0D1526] border border-slate-800/80 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs text-slate-400">
                {previewScenario.industry} · {previewScenario.region} · {previewScenario.companyName}
              </div>
              <h2 className="text-xl font-semibold text-white">{previewScenario.title}</h2>
            </div>
            <button
              type="button"
              onClick={() => onLaunchScenario(previewScenario)}
              className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white flex items-center gap-2"
            >
              <Play className="w-4 h-4" />
              <span>Launch inside CEO 72 Engine</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
            <div className="p-4 rounded-lg bg-[#111B30] border border-slate-800 space-y-2">
              <h3 className="font-semibold text-white text-sm">Company & Crisis Briefing</h3>
              <p className="text-slate-300 leading-relaxed">{previewScenario.companyBackground}</p>
              <p className="text-slate-200 leading-relaxed pt-1">{previewScenario.initialSituation}</p>
            </div>
            <div className="p-4 rounded-lg bg-[#111B30] border border-slate-800 space-y-2">
              <h3 className="font-semibold text-white text-sm">Boardroom Stakeholders (4)</h3>
              <div className="space-y-2">
                {Object.values(previewScenario.stakeholders).map((s) => (
                  <div key={s.id} className="p-2.5 rounded bg-[#0A1020] border border-slate-800">
                    <div className="font-semibold text-white">
                      {s.name} · <span className="text-blue-300">{s.role}</span>
                    </div>
                    <div className="text-slate-400">{s.mainConcern}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-white text-sm">
              Decision Architecture ({previewScenario.decisionOptions.length} Choices across 3 Stages)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {([1, 2, 3] as const).map((st) => (
                <div key={st} className="p-4 rounded-lg bg-[#0A1020] border border-slate-800 space-y-2">
                  <div className="font-semibold text-blue-300">
                    {previewScenario.stageMetadata[st].title}
                  </div>
                  {previewScenario.decisionOptions
                    .filter((o) => o.stage === st)
                    .map((opt) => (
                      <div key={opt.id} className="pt-2 border-t border-slate-800/80">
                        <div className="font-medium text-white">
                          {opt.code}. {opt.title}
                        </div>
                        <div className="text-slate-400">{opt.subtitle}</div>
                      </div>
                    ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

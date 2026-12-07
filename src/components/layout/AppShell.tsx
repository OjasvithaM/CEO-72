import React, { useState } from 'react';
import {
  Activity,
  Award,
  Bell,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  GraduationCap,
  Handshake,
  Layers,
  LayoutDashboard,
  Menu,
  RotateCcw,
  Scale,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { getSessionStageMetadata } from '../../engine/simulationEngine';
import { AuthUser, SimulationSession } from '../../types/simulation';

export type NavSectionId =
  | 'overview'
  | 'crisis'
  | 'boardroom'
  | 'decisions'
  | 'butterfly'
  | 'passport'
  | 'dealmaster'
  | 'studio'
  | 'teacher';

interface NavItem {
  id: NavSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
  group: 'simulation' | 'ecosystem';
}

interface AppShellProps {
  activeNav: NavSectionId;
  onNavigate: (id: NavSectionId) => void;
  session: SimulationSession;
  currentUser: AuthUser | null;
  onOpenAuth: () => void;
  onOpenNotifications: () => void;
  onOpenSettings: () => void;
  onRequestReset: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeNav,
  onNavigate,
  session,
  currentUser,
  onOpenAuth,
  onOpenNotifications,
  onOpenSettings,
  onRequestReset,
  children,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeEventsCount = session.history.events.filter((e) => !e.isResolved).length;

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Executive Overview', icon: LayoutDashboard, group: 'simulation' },
    {
      id: 'crisis',
      label: 'Crisis Room',
      icon: Activity,
      badgeCount: activeEventsCount > 0 ? activeEventsCount : undefined,
      group: 'simulation',
    },
    { id: 'boardroom', label: 'AI Boardroom', icon: Users, group: 'simulation' },
    {
      id: 'decisions',
      label: 'Decision Centre',
      icon: Scale,
      badgeCount: session.pendingDecisionStage ? 1 : undefined,
      group: 'simulation',
    },
    { id: 'butterfly', label: 'Butterfly Effect Lab', icon: GitBranch, group: 'simulation' },
    { id: 'passport', label: 'Leadership Passport', icon: Award, group: 'simulation' },
    { id: 'dealmaster', label: 'DealMaster Arena', icon: Handshake, group: 'ecosystem' },
    { id: 'studio', label: 'Scenario Studio', icon: Layers, group: 'ecosystem' },
    { id: 'teacher', label: 'Teacher Command', icon: GraduationCap, group: 'ecosystem' },
  ];

  const severityColor =
    session.company.crisisSeverity === 'contained'
      ? 'text-teal-400'
      : session.company.crisisSeverity === 'elevated'
      ? 'text-amber-400'
      : 'text-red-400';

  const stageMeta = getSessionStageMetadata(session, session.company.stage);

  const handleNavClick = (id: NavSectionId) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  const renderNavButton = (item: NavItem, mobile = false) => {
    const Icon = item.icon;
    const isActive = activeNav === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleNavClick(item.id)}
        title={!mobile && sidebarCollapsed ? item.label : undefined}
        aria-current={isActive ? 'page' : undefined}
        className={`w-full flex items-center gap-3 px-3 ${
          mobile ? 'py-2.5' : 'py-2.5'
        } rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-500 ${
          isActive
            ? 'bg-blue-600/15 text-blue-300 border border-blue-500/30'
            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
        }`}
      >
        <Icon className="w-4 h-4 shrink-0" />
        {(mobile || !sidebarCollapsed) && (
          <>
            <span className="flex-1 text-left truncate">{item.label}</span>
            {typeof item.badgeCount === 'number' && (
              <span className="font-mono tabular-nums text-xs text-amber-400">
                {item.badgeCount}
              </span>
            )}
          </>
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-[#060B18] text-slate-100 flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`no-print hidden lg:flex flex-col shrink-0 border-r border-slate-800/80 bg-[#0A1120] transition-all duration-200 ${
          sidebarCollapsed ? 'w-[74px]' : 'w-[256px]'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80">
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <div className="text-base font-semibold tracking-tight text-white whitespace-nowrap truncate">
                CEO 72
              </div>
              <div className="text-[11px] text-slate-400 whitespace-nowrap truncate">
                The Living Boardroom
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand navigation sidebar' : 'Collapse navigation sidebar'}
            className="p-2 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 focus-visible:outline-2 focus-visible:outline-blue-500 transition-colors"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav aria-label="Main modules" className="flex-1 py-4 px-3 space-y-4 overflow-y-auto">
          <div className="space-y-1">
            {!sidebarCollapsed && (
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Crisis Simulation
              </div>
            )}
            {navItems.filter((i) => i.group === 'simulation').map((item) => renderNavButton(item))}
          </div>

          <div className="space-y-1 pt-2 border-t border-slate-800/80">
            {!sidebarCollapsed && (
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Intelligence Ecosystem
              </div>
            )}
            {navItems.filter((i) => i.group === 'ecosystem').map((item) => renderNavButton(item))}
          </div>
        </nav>

        <div className="p-3 border-t border-slate-800/80 space-y-2">
          {!sidebarCollapsed && (
            <div className="px-2 py-1.5 text-xs text-slate-400 space-y-1">
              <div className="text-slate-300 font-medium truncate">
                {session.company.companyName}
              </div>
              <div className="truncate">
                {session.persistenceMode === 'supabase'
                  ? 'Supabase PostgreSQL'
                  : session.persistenceMode === 'server_local_store'
                  ? 'Server Store + Local'
                  : 'Local Demo Storage'}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={onRequestReset}
            aria-label="Reset simulation"
            title="Reset simulation"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Reset Simulation</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#0A1120] border-r border-slate-800 flex flex-col z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
              <div>
                <div className="text-base font-semibold text-white">CEO 72</div>
                <div className="text-xs text-slate-400">The Living Boardroom</div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav aria-label="Mobile navigation" className="flex-1 p-3 space-y-3 overflow-y-auto">
              <div className="space-y-1">
                {navItems
                  .filter((i) => i.group === 'simulation')
                  .map((item) => renderNavButton(item, true))}
              </div>
              <div className="space-y-1 pt-2 border-t border-slate-800">
                {navItems
                  .filter((i) => i.group === 'ecosystem')
                  .map((item) => renderNavButton(item, true))}
              </div>
            </nav>
            <div className="p-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onRequestReset();
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-medium text-slate-200 bg-slate-900 border border-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Simulation</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Command Header */}
        <header className="no-print h-16 px-3 sm:px-6 border-b border-slate-800/80 bg-[#0A1120]/90 backdrop-blur-sm sticky top-0 z-30 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-md text-slate-300 hover:bg-slate-800 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0 flex items-center gap-2.5 text-sm">
              <span className="font-semibold text-white whitespace-nowrap truncate">
                {session.company.companyName}
              </span>
              <span className="hidden sm:inline text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="hidden sm:inline text-slate-400 truncate">
                {stageMeta.title}
              </span>
              <span className="hidden md:inline text-slate-600" aria-hidden="true">
                ·
              </span>
              <span
                className={`hidden md:inline font-medium capitalize whitespace-nowrap ${severityColor}`}
              >
                {session.company.status === 'completed'
                  ? '72h Mandate Complete'
                  : `${session.company.crisisSeverity} Risk`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenAuth}
              aria-label="Workspace role access and sign in"
              className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 border border-slate-800 flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0 transition-colors"
            >
              <ShieldCheck
                className={`w-3.5 h-3.5 ${currentUser ? 'text-teal-400' : 'text-slate-400'}`}
              />
              <span className="hidden md:inline text-slate-200 capitalize">
                {currentUser ? `${currentUser.role}` : 'Sign In'}
              </span>
            </button>

            <div
              className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#0F172A] border border-slate-800 flex items-center gap-1.5 sm:gap-2 text-xs whitespace-nowrap"
              aria-label="Simulated time remaining"
            >
              <span className="text-slate-400 hidden sm:inline">Clock</span>
              <span className="font-mono tabular-nums font-semibold text-blue-300">
                {session.company.hoursRemaining}h
                <span className="hidden sm:inline"> remaining</span>
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label={`Open notifications (${session.unreadNotifications} unread)`}
              className="relative p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/70 border border-slate-800/80 transition-colors focus-visible:outline-2 focus-visible:outline-blue-500"
            >
              <Bell className="w-4 h-4" />
              {session.unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-white font-mono text-[10px] tabular-nums flex items-center justify-center">
                  {session.unreadNotifications > 9 ? '9+' : session.unreadNotifications}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open CEO profile and simulation settings"
              className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800/80 border border-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500"
            >
              <img
                src="/src/assets/images/ceo_executive_avatar_1796572247616.jpg"
                alt={session.ceoName}
                referrerPolicy="no-referrer"
                className="w-6 h-6 rounded-full object-cover border border-slate-700"
              />
              <span className="hidden sm:inline text-xs font-medium text-slate-200 max-w-[120px] truncate">
                {session.ceoName}
              </span>
              <Settings className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>
        </header>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

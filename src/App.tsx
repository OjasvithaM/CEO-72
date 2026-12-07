import { useCallback, useEffect, useState } from 'react';
import { AuthModal } from './components/auth/AuthModal';
import { AppShell, NavSectionId } from './components/layout/AppShell';
import {
  ConfirmResetModal,
  NotificationsDrawer,
  SettingsModal,
} from './components/layout/Modals';
import { applyNegotiationOutcomeToSession } from './engine/negotiationEngine';
import {
  createInitialSession,
  executeDecision,
  resolveCrisisEvent,
  runTacticalBriefingStep,
} from './engine/simulationEngine';
import { Boardroom } from './pages/Boardroom';
import { ButterflyLab } from './pages/ButterflyLab';
import { CrisisRoom } from './pages/CrisisRoom';
import { Dashboard } from './pages/Dashboard';
import { DealMaster } from './pages/DealMaster';
import { DecisionCentre } from './pages/DecisionCentre';
import { LeadershipPassport } from './pages/LeadershipPassport';
import { ScenarioStudio } from './pages/ScenarioStudio';
import { TeacherCommandCenter } from './pages/TeacherCommandCenter';
import {
  AppSettings,
  BackendCapabilities,
  fetchBackendCapabilities,
  loadLocalSession,
  loadLocalSettings,
  persistSession,
  resetLocalSession,
  saveLocalSettings,
} from './services/databaseService';
import {
  fetchScenarios,
  fetchStudentAssignments,
} from './services/ecosystemService';
import {
  AuthUser,
  BoardroomMessage,
  CustomScenario,
  DecisionOption,
  NegotiationOutcome,
  SimulationAssignment,
  SimulationSession,
} from './types/simulation';

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSectionId>('overview');
  const [settings, setSettings] = useState<AppSettings>(() => loadLocalSettings());
  const [capabilities, setCapabilities] = useState<BackendCapabilities>({
    geminiConfigured: false,
    supabaseConfigured: false,
    persistenceMode: 'local_demo',
  });

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [studentAssignments, setStudentAssignments] = useState<SimulationAssignment[]>([]);

  const [session, setSession] = useState<SimulationSession>(() => {
    const existing = loadLocalSession();
    if (existing) return existing;
    return createInitialSession('local_demo', loadLocalSettings().ceoName);
  });

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    fetchBackendCapabilities().then((caps) => {
      setCapabilities(caps);
      setSession((prev) => ({
        ...prev,
        persistenceMode: caps.persistenceMode,
      }));
    });
  }, []);

  useEffect(() => {
    if (currentUser?.role === 'student') {
      fetchStudentAssignments().then((res) => {
        setStudentAssignments(res.assignments);
      });
    } else {
      setStudentAssignments([]);
    }
  }, [currentUser?.id, currentUser?.role]);

  const commitSessionUpdate = useCallback(
    (updater: (prev: SimulationSession) => SimulationSession) => {
      setSession((prev) => {
        const next = updater(prev);
        void persistSession(next);
        return next;
      });
    },
    []
  );

  const handleConfirmDecision = (option: DecisionOption) => {
    commitSessionUpdate((prev) => executeDecision(prev, option));
    setActiveNav('butterfly');
  };

  const handleResolveEvent = (eventId: string, actionId: string) => {
    commitSessionUpdate((prev) => resolveCrisisEvent(prev, eventId, actionId));
  };

  const handleRunTacticalSprint = (
    focus: 'operations' | 'workforce' | 'customer' | 'investor'
  ) => {
    commitSessionUpdate((prev) => runTacticalBriefingStep(prev, focus));
  };

  const handleAddBoardroomMessages = (messages: BoardroomMessage[]) => {
    commitSessionUpdate((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      history: {
        ...prev.history,
        boardroomLogs: [...prev.history.boardroomLogs, ...messages],
      },
    }));
  };

  const handleApplyNegotiationOutcome = (outcome: NegotiationOutcome) => {
    commitSessionUpdate((prev) => applyNegotiationOutcomeToSession(prev, outcome));
  };

  const handleLaunchScenario = (scenario: CustomScenario, assignmentId?: string) => {
    const fresh = resetLocalSession(
      capabilities.persistenceMode,
      currentUser?.name || settings.ceoName,
      scenario,
      assignmentId
    );
    setSession(fresh);
    void persistSession(fresh);
    setActiveNav('overview');
  };

  const handleStartStudentAssignment = async (assignment: SimulationAssignment) => {
    const list = await fetchScenarios();
    const targetScenario = list.find((s) => s.id === assignment.scenarioId);
    handleLaunchScenario(
      targetScenario ??
        ({
          id: assignment.scenarioId,
        } as CustomScenario),
      assignment.id
    );
  };

  const handleSaveSettings = (nextSettings: AppSettings) => {
    setSettings(nextSettings);
    saveLocalSettings(nextSettings);
    commitSessionUpdate((prev) => ({
      ...prev,
      ceoName: nextSettings.ceoName,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleConfirmReset = () => {
    const fresh = resetLocalSession(
      capabilities.persistenceMode,
      settings.ceoName,
      session.activeScenario,
      session.assignmentId
    );
    setSession(fresh);
    void persistSession(fresh);
    setResetModalOpen(false);
    setActiveNav('overview');
  };

  const handleOpenNotifications = () => {
    setNotificationsOpen(true);
    if (session.unreadNotifications > 0) {
      commitSessionUpdate((prev) => ({
        ...prev,
        unreadNotifications: 0,
      }));
    }
  };

  return (
    <AppShell
      activeNav={activeNav}
      onNavigate={setActiveNav}
      session={session}
      currentUser={currentUser}
      onOpenAuth={() => setAuthModalOpen(true)}
      onOpenNotifications={handleOpenNotifications}
      onOpenSettings={() => setSettingsOpen(true)}
      onRequestReset={() => setResetModalOpen(true)}
    >
      {activeNav === 'overview' && (
        <Dashboard
          session={session}
          studentAssignments={studentAssignments}
          onStartAssignment={handleStartStudentAssignment}
          onNavigate={setActiveNav}
        />
      )}
      {activeNav === 'crisis' && (
        <CrisisRoom
          session={session}
          forceDemoAI={settings.forceDemoAI}
          onResolveEvent={handleResolveEvent}
          onRunTacticalSprint={handleRunTacticalSprint}
          onNavigate={setActiveNav}
        />
      )}
      {activeNav === 'boardroom' && (
        <Boardroom
          session={session}
          geminiConfigured={capabilities.geminiConfigured}
          forceDemoAI={settings.forceDemoAI}
          onAddMessages={handleAddBoardroomMessages}
        />
      )}
      {activeNav === 'decisions' && (
        <DecisionCentre
          session={session}
          forceDemoAI={settings.forceDemoAI}
          onConfirmDecision={handleConfirmDecision}
          onNavigate={setActiveNav}
        />
      )}
      {activeNav === 'butterfly' && (
        <ButterflyLab session={session} onNavigate={setActiveNav} />
      )}
      {activeNav === 'passport' && (
        <LeadershipPassport
          session={session}
          forceDemoAI={settings.forceDemoAI}
          onNavigate={setActiveNav}
        />
      )}
      {activeNav === 'dealmaster' && (
        <DealMaster
          session={session}
          forceDemoAI={settings.forceDemoAI}
          onApplyNegotiationOutcome={handleApplyNegotiationOutcome}
          onNavigate={setActiveNav}
        />
      )}
      {activeNav === 'studio' && (
        <ScenarioStudio
          currentUser={currentUser}
          activeScenarioId={session.scenarioId}
          onLaunchScenario={(sc) => handleLaunchScenario(sc)}
          onRequestAuth={() => setAuthModalOpen(true)}
        />
      )}
      {activeNav === 'teacher' && (
        <TeacherCommandCenter
          currentUser={currentUser}
          onRequestAuth={() => setAuthModalOpen(true)}
        />
      )}

      <AuthModal
        open={authModalOpen}
        currentUser={currentUser}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(user) => {
          setCurrentUser(user);
          if (user) {
            setSession((prev) => ({ ...prev, ceoName: user.name }));
          }
        }}
      />

      <NotificationsDrawer
        open={notificationsOpen}
        session={session}
        onClose={() => setNotificationsOpen(false)}
        onGoToCrisis={() => setActiveNav('crisis')}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        capabilities={capabilities}
        session={session}
        onClose={() => setSettingsOpen(false)}
        onSaveSettings={handleSaveSettings}
        onRequestReset={() => setResetModalOpen(true)}
      />

      <ConfirmResetModal
        open={resetModalOpen}
        onCancel={() => setResetModalOpen(false)}
        onConfirm={handleConfirmReset}
      />
    </AppShell>
  );
}

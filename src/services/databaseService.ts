import { createInitialSession } from '../engine/simulationEngine';
import { AuthUser, CustomScenario, PersistenceMode, SimulationSession } from '../types/simulation';

const LOCAL_STORAGE_KEY = 'ceo72_living_boardroom_session_v1';
const LOCAL_SETTINGS_KEY = 'ceo72_living_boardroom_settings_v1';

// In-memory auth token only (never written to localStorage per security guidelines)
let inMemoryAuthToken: string | null = null;

export function setAuthTokenInMemory(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getAuthHeaders(): Record<string, string> {
  if (!inMemoryAuthToken) return {};
  return { Authorization: `Bearer ${inMemoryAuthToken}` };
}

export interface BackendCapabilities {
  geminiConfigured: boolean;
  supabaseConfigured: boolean;
  persistenceMode: PersistenceMode;
}

export interface AppSettings {
  forceDemoAI: boolean;
  ceoName: string;
}

export async function fetchBackendCapabilities(): Promise<BackendCapabilities> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) {
      return {
        geminiConfigured: false,
        supabaseConfigured: false,
        persistenceMode: 'local_demo',
      };
    }
    const data = await res.json();
    const resolvedMode: PersistenceMode =
      data.persistenceMode === 'supabase'
        ? 'supabase'
        : data.persistenceMode === 'server_local_store'
        ? 'server_local_store'
        : 'local_demo';
    return {
      geminiConfigured: Boolean(data.geminiConfigured),
      supabaseConfigured: resolvedMode === 'supabase',
      persistenceMode: resolvedMode,
    };
  } catch {
    return {
      geminiConfigured: false,
      supabaseConfigured: false,
      persistenceMode: 'local_demo',
    };
  }
}

export function loadLocalSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(LOCAL_SETTINGS_KEY);
    if (!raw) return { forceDemoAI: false, ceoName: 'Arjun Vardhan' };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      forceDemoAI: Boolean(parsed.forceDemoAI),
      ceoName:
        typeof parsed.ceoName === 'string' && parsed.ceoName.trim()
          ? parsed.ceoName.trim()
          : 'Arjun Vardhan',
    };
  } catch {
    return { forceDemoAI: false, ceoName: 'Arjun Vardhan' };
  }
}

export function saveLocalSettings(settings: AppSettings): void {
  try {
    window.localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadLocalSession(): SimulationSession | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SimulationSession;
    if (!parsed?.company || !parsed?.stakeholders || !parsed?.history) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function persistSession(
  session: SimulationSession
): Promise<{ mode: PersistenceMode; syncedRemote: boolean; error?: string }> {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Continue to attempt remote persistence if configured
  }

  try {
    const res = await fetch('/api/sessions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ session }),
    });
    const data = await res.json();
    if (res.ok && data.configured) {
      return {
        mode: data.persistenceMode === 'supabase' ? 'supabase' : 'server_local_store',
        syncedRemote: true,
      };
    }
    return {
      mode: 'local_demo',
      syncedRemote: false,
      error: res.ok ? undefined : data.error,
    };
  } catch (err) {
    return {
      mode: 'local_demo',
      syncedRemote: false,
      error: err instanceof Error ? err.message : 'Offline',
    };
  }
}

export function resetLocalSession(
  persistenceMode: PersistenceMode,
  ceoName: string,
  customScenario?: CustomScenario,
  assignmentId?: string
): SimulationSession {
  const fresh = createInitialSession(persistenceMode, ceoName, customScenario, assignmentId);
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore storage errors
  }
  return fresh;
}

export async function loginAccount(email: string, password: string): Promise<{ ok: boolean; user?: AuthUser; error?: string }> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (res.ok && data.ok && data.token && data.user) {
      setAuthTokenInMemory(data.token);
      return { ok: true, user: data.user };
    }
    return { ok: false, error: data.error || 'Sign-in failed.' };
  } catch {
    return { ok: false, error: 'Network error reaching authentication service.' };
  }
}

export async function registerAccount(params: {
  email: string;
  name: string;
  password: string;
  role: 'student' | 'teacher' | 'admin';
  teamName?: string;
}): Promise<{ ok: boolean; user?: AuthUser; error?: string }> {
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (res.ok && data.ok && data.token && data.user) {
      setAuthTokenInMemory(data.token);
      return { ok: true, user: data.user };
    }
    return { ok: false, error: data.error || 'Registration failed.' };
  } catch {
    return { ok: false, error: 'Network error reaching registration service.' };
  }
}

export async function sandboxSignIn(role: 'student' | 'teacher' | 'admin'): Promise<{ ok: boolean; user?: AuthUser; error?: string }> {
  try {
    const res = await fetch('/api/auth/sandbox-signin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    const data = await res.json();
    if (res.ok && data.ok && data.token && data.user) {
      setAuthTokenInMemory(data.token);
      return { ok: true, user: data.user };
    }
    return { ok: false, error: data.error || 'Sandbox sign-in failed.' };
  } catch {
    return { ok: false, error: 'Network error reaching authentication service.' };
  }
}

export function logoutAccount(): void {
  setAuthTokenInMemory(null);
}

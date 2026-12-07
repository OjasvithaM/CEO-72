import React, { useState } from 'react';
import { LogOut, ShieldCheck, UserCheck, X } from 'lucide-react';
import {
  loginAccount,
  logoutAccount,
  registerAccount,
  sandboxSignIn,
} from '../../services/databaseService';
import { AuthUser, UserRole } from '../../types/simulation';

interface AuthModalProps {
  open: boolean;
  currentUser: AuthUser | null;
  onClose: () => void;
  onAuthenticated: (user: AuthUser | null) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  currentUser,
  onClose,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [teamName, setTeamName] = useState('Cohort Alpha');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    if (mode === 'login') {
      const res = await loginAccount(email, password);
      setLoading(false);
      if (!res.ok || !res.user) {
        setError(res.error || 'Sign-in failed.');
        return;
      }
      onAuthenticated(res.user);
      onClose();
    } else {
      const res = await registerAccount({
        email,
        name,
        password,
        role,
        teamName: role === 'student' ? teamName : undefined,
      });
      setLoading(false);
      if (!res.ok || !res.user) {
        setError(res.error || 'Registration failed.');
        return;
      }
      onAuthenticated(res.user);
      onClose();
    }
  };

  const handleSandboxSwitch = async (targetRole: UserRole) => {
    setError('');
    setLoading(true);
    const res = await sandboxSignIn(targetRole);
    setLoading(false);
    if (!res.ok || !res.user) {
      setError(res.error || 'Sandbox switch failed.');
      return;
    }
    onAuthenticated(res.user);
    onClose();
  };

  const handleSignOut = () => {
    logoutAccount();
    onAuthenticated(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl bg-[#0D1526] border border-slate-800 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="auth-modal-title" className="text-lg font-semibold text-white">
              Workspace Access & Role Authentication
            </h2>
            <p className="text-xs text-slate-400">
              Server-verified HMAC Bearer sessions enforcing Student, Teacher, and Administrator permissions.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {currentUser && (
          <div className="p-4 rounded-lg bg-[#111B30] border border-slate-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <UserCheck className="w-4 h-4 text-teal-400 shrink-0" />
                <span className="truncate">{currentUser.name}</span>
              </div>
              <div className="text-xs text-slate-400 truncate">
                {currentUser.email} · Role:{' '}
                <span className="text-blue-300 font-medium capitalize">{currentUser.role}</span>
                {currentUser.teamName ? ` · ${currentUser.teamName}` : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-red-300 hover:text-white bg-red-950/40 border border-red-500/30 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        )}

        {/* Role Sandbox Switcher backed by real server auth */}
        <div className="p-4 rounded-lg bg-[#0A1020] border border-slate-800 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <ShieldCheck className="w-4 h-4 text-blue-400" />
            <span>Quick Role Sign-In (Verified Server Accounts)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleSandboxSwitch('student')}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-[#111B30] hover:bg-slate-800 border border-slate-700 text-slate-200 text-left"
            >
              <div className="font-semibold text-white">Student CEO</div>
              <div className="text-[11px] text-slate-400">Aarav Kulkarni</div>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleSandboxSwitch('teacher')}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-[#111B30] hover:bg-slate-800 border border-slate-700 text-slate-200 text-left"
            >
              <div className="font-semibold text-blue-300">Educator / Faculty</div>
              <div className="text-[11px] text-slate-400">Prof. R. Nair</div>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleSandboxSwitch('admin')}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-[#111B30] hover:bg-slate-800 border border-slate-700 text-slate-200 text-left"
            >
              <div className="font-semibold text-amber-300">Administrator</div>
              <div className="text-[11px] text-slate-400">Dr. M. Sundaram</div>
            </button>
          </div>
        </div>

        {/* Standard Email & Password Auth */}
        <div className="flex border-b border-slate-800 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`px-4 py-2 border-b-2 transition-colors ${
              mode === 'login'
                ? 'border-blue-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Sign In with Email
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`px-4 py-2 border-b-2 transition-colors ${
              mode === 'register'
                ? 'border-blue-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1" htmlFor="auth-name">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
                  placeholder="Executive or faculty name"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1" htmlFor="auth-role">
                  Role
                </label>
                <select
                  id="auth-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher / Educator</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
            </div>
          )}

          {mode === 'register' && role === 'student' && (
            <div>
              <label className="block text-xs text-slate-300 mb-1" htmlFor="auth-team">
                Cohort / Team Name
              </label>
              <input
                id="auth-team"
                type="text"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
              />
            </div>
          )}

          <div>
            <label className="block text-xs text-slate-300 mb-1" htmlFor="auth-email">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
              placeholder="name@institution.edu"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1" htmlFor="auth-password">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
              placeholder="Minimum 6 characters"
            />
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 bg-slate-900 border border-slate-700"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-60"
            >
              {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create & Sign In'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

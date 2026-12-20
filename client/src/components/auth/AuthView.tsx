import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Moon, Sparkles, Sun } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useUiStore } from '../../store/uiStore';
import { MessengerLogo } from '../common/MessengerLogo';

const DEMO_ACCOUNTS = [
  { name: 'Ali Khan', email: 'ali@messenger.demo', role: 'Admin in SCD Team' },
  { name: 'Sara Ahmed', email: 'sara@messenger.demo', role: 'Frontend Lead' },
  { name: 'Omar Raza', email: 'omar@messenger.demo', role: 'Backend Lead' },
  { name: 'Zara Malik', email: 'zara@messenger.demo', role: 'UI/UX Designer' },
];

export function AuthView() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const { login, register, isLoading, error, clearError } = useAuthStore();
  const { darkMode, toggleDarkMode } = useUiStore();

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    clearError();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      if (mode === 'login') {
        await login(identifier, password);
      } else {
        await register({ email, username, displayName, password });
      }
    } catch {
      // Error already surfaced in authStore
    }
  };

  const fillDemo = (demoEmail: string) => {
    setMode('login');
    clearError();
    setIdentifier(demoEmail);
    setPassword('Password123!');
  };

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-y-auto bg-gradient-to-br from-blue-50 via-white to-purple-50 p-4 dark:from-[#18191a] dark:via-[#1c1e21] dark:to-[#1e1b2e]">
      <button
        type="button"
        onClick={toggleDarkMode}
        className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-slate-600 shadow-sm backdrop-blur transition hover:bg-white dark:bg-[#242526] dark:text-slate-300 dark:hover:bg-[#3a3b3c]"
        title="Toggle theme"
      >
        {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </button>

      <div className="grid w-full max-w-4xl items-center gap-8 md:grid-cols-2">
        {/* Brand column */}
        <div className="hidden flex-col space-y-5 md:flex">
          <div className="flex items-center gap-3">
            <MessengerLogo size={54} />
            <span className="bg-gradient-to-r from-[#0084FF] via-[#A033FF] to-[#FF5280] bg-clip-text text-4xl font-extrabold tracking-tight text-transparent">
              Messenger
            </span>
          </div>
          <h1 className="text-3xl leading-tight font-bold text-slate-900 dark:text-white">
            Hang out anytime, anywhere.
          </h1>
          <p className="text-base leading-relaxed text-slate-600 dark:text-slate-400">
            Real-time 1-on-1 & group messaging with reactions, replies, typing indicators, read
            receipts, custom themes, and dark mode — built with clean layered TypeScript
            architecture.
          </p>
          <div className="rounded-2xl border border-slate-200/80 bg-white/70 p-4 backdrop-blur dark:border-[#3e4042] dark:bg-[#242526]/80">
            <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">
              <Sparkles className="h-3.5 w-3.5" />
              Demo Accounts (Password: Password123!)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left transition hover:border-blue-400 hover:bg-blue-50/50 dark:border-[#3e4042] dark:bg-[#3a3b3c] dark:hover:border-blue-500"
                >
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {acc.name}
                  </div>
                  <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {acc.role}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Form card */}
        <div className="w-full rounded-3xl border border-slate-200/80 bg-white p-7 shadow-xl shadow-slate-900/5 dark:border-[#3e4042] dark:bg-[#242526]">
          <div className="mb-6 flex items-center justify-center gap-2.5 md:hidden">
            <MessengerLogo size={38} />
            <span className="bg-gradient-to-r from-[#0084FF] via-[#A033FF] to-[#FF5280] bg-clip-text text-2xl font-extrabold text-transparent">
              Messenger
            </span>
          </div>

          <div className="mb-6 flex rounded-xl bg-slate-100 p-1 dark:bg-[#3a3b3c]">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-[#242526] dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-[#242526] dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'login' ? (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Email or username
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="ali@messenger.demo"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-[#3e4042] dark:bg-[#3a3b3c] dark:text-white dark:focus:bg-[#3a3b3c]"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Full name
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ayesha Tariq"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-[#3e4042] dark:bg-[#3a3b3c] dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="ayesha_t"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-[#3e4042] dark:bg-[#3a3b3c] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ayesha@demo.com"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-[#3e4042] dark:bg-[#3a3b3c] dark:text-white"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 pr-10 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-[#3e4042] dark:bg-[#3a3b3c] dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-xl bg-gradient-to-r from-[#0084FF] to-[#0066EE] py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-500/25 transition hover:brightness-110 disabled:opacity-60"
            >
              {isLoading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Continue to Messenger'
                  : 'Create Account'}
            </button>
          </form>

          {/* Compact demo picker on mobile */}
          <div className="mt-5 border-t border-slate-100 pt-4 md:hidden dark:border-[#3e4042]">
            <p className="mb-2 text-center text-[11px] font-medium text-slate-400">
              Quick Demo Fill (Password123!)
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-blue-100 hover:text-blue-700 dark:bg-[#3a3b3c] dark:text-slate-200"
                >
                  {acc.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

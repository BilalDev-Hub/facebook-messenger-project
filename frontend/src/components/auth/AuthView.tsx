import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, FileCode2, Moon, Sun } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useUiStore } from '../../store/uiStore';
import { MessengerLogo } from '../common/MessengerLogo';

const DEMO_ACCOUNTS = [
  { name: 'Ali Khan', email: 'ali@messenger.demo', role: 'Group admin' },
  { name: 'Sara Ahmed', email: 'sara@messenger.demo', role: 'Frontend' },
  { name: 'Omar Raza', email: 'omar@messenger.demo', role: 'Backend' },
  { name: 'Zara Malik', email: 'zara@messenger.demo', role: 'Design' },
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
      // Error surfaced via authStore
    }
  };

  const fillDemo = (demoEmail: string) => {
    setMode('login');
    clearError();
    setIdentifier(demoEmail);
    setPassword('Password123!');
  };

  return (
    <div className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-y-auto bg-[#f6f7f9] px-5 pt-16 pb-8 text-[#111318] md:py-8 dark:bg-[#111214] dark:text-[#eceef2]">
      <div className="absolute top-5 right-5 flex items-center gap-2">
        <a
          href="/api/docs"
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-black/8 bg-white px-3 text-xs font-medium text-[#525866] transition hover:border-black/15 hover:text-[#111318] dark:border-white/10 dark:bg-[#1b1c1f] dark:text-[#a1a7b3] dark:hover:border-white/20 dark:hover:text-white"
        >
          <FileCode2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          API docs
        </a>
        <button
          type="button"
          onClick={toggleDarkMode}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-black/8 bg-white text-[#525866] transition hover:border-black/15 hover:text-[#111318] dark:border-white/10 dark:bg-[#1b1c1f] dark:text-[#a1a7b3] dark:hover:border-white/20 dark:hover:text-white"
          title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
        >
          {darkMode ? (
            <Sun className="h-4 w-4" strokeWidth={1.75} />
          ) : (
            <Moon className="h-4 w-4" strokeWidth={1.75} />
          )}
        </button>
      </div>

      <div className="grid w-full max-w-4xl items-center gap-10 md:grid-cols-[1.08fr_0.92fr]">
        {/* Left editorial column */}
        <div className="hidden flex-col space-y-6 md:flex">
          <div className="flex items-center gap-3">
            <MessengerLogo size={42} />
            <span
              className="text-2xl font-bold tracking-tight text-[#111318] dark:text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Messenger
            </span>
          </div>

          <div className="space-y-3">
            <h1 className="text-[38px] leading-[1.12] font-extrabold tracking-tight text-[#111318] dark:text-white">
              Direct messaging,
              <br />
              built for clarity.
            </h1>
            <p className="max-w-md text-[15px] leading-relaxed text-[#525866] dark:text-[#a1a7b3]">
              Real-time 1-on-1 and group chats with voice notes, media sharing, message forwarding,
              read receipts, and custom themes.
            </p>
          </div>

          <div className="rounded-2xl border border-black/8 bg-white p-4 dark:border-white/8 dark:bg-[#1b1c1f]">
            <div className="mb-3 flex items-baseline justify-between">
              <span className="text-xs font-semibold text-[#111318] dark:text-white">
                Sample accounts
              </span>
              <span className="text-xs text-[#767d8a] tabular-nums dark:text-[#7b818e]">
                Password: Password123!
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className="flex flex-col rounded-xl border border-black/8 bg-[#f8f9fb] px-3 py-2.5 text-left transition hover:border-[#0084FF]/45 hover:bg-white dark:border-white/8 dark:bg-[#222428] dark:hover:border-[#0084FF]/60 dark:hover:bg-[#282a2f]"
                >
                  <span className="text-[13.5px] font-semibold text-[#111318] dark:text-white">
                    {acc.name}
                  </span>
                  <span className="truncate text-xs text-[#767d8a] dark:text-[#8c93a0]">
                    {acc.role}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right sign-in card */}
        <div
          className="modal-enter w-full rounded-2xl border border-black/8 bg-white p-7 dark:border-white/10 dark:bg-[#1b1c1f]"
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          <div className="mb-6 flex items-center justify-center gap-2.5 md:hidden">
            <MessengerLogo size={36} />
            <span
              className="text-2xl font-bold tracking-tight text-[#111318] dark:text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Messenger
            </span>
          </div>

          <div className="mb-6 grid grid-cols-2 rounded-xl border border-black/6 bg-[#f2f4f7] p-1 dark:border-white/8 dark:bg-[#141518]">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-lg py-2 text-[13.5px] font-semibold transition ${
                mode === 'login'
                  ? 'bg-white text-[#111318] shadow-xs dark:bg-[#26282d] dark:text-white'
                  : 'text-[#525866] hover:text-[#111318] dark:text-[#8c93a0] dark:hover:text-white'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`rounded-lg py-2 text-[13.5px] font-semibold transition ${
                mode === 'register'
                  ? 'bg-white text-[#111318] shadow-xs dark:bg-[#26282d] dark:text-white'
                  : 'text-[#525866] hover:text-[#111318] dark:text-[#8c93a0] dark:hover:text-white'
              }`}
            >
              Create account
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'login' ? (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#525866] dark:text-[#a1a7b3]">
                  Email or username
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="ali@messenger.demo"
                  className="w-full rounded-xl border border-black/10 bg-[#f8f9fb] px-3.5 py-2.5 text-sm text-[#111318] placeholder-[#8c93a0] outline-none transition focus:border-[#0084FF] focus:bg-white focus:ring-2 focus:ring-[#0084FF]/15 dark:border-white/10 dark:bg-[#141518] dark:text-white dark:focus:border-[#0084FF] dark:focus:bg-[#181a1f]"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#525866] dark:text-[#a1a7b3]">
                    Full name
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ayesha Tariq"
                    className="w-full rounded-xl border border-black/10 bg-[#f8f9fb] px-3.5 py-2.5 text-sm text-[#111318] placeholder-[#8c93a0] outline-none transition focus:border-[#0084FF] focus:bg-white focus:ring-2 focus:ring-[#0084FF]/15 dark:border-white/10 dark:bg-[#141518] dark:text-white dark:focus:border-[#0084FF] dark:focus:bg-[#181a1f]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#525866] dark:text-[#a1a7b3]">
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="ayesha_t"
                      className="w-full rounded-xl border border-black/10 bg-[#f8f9fb] px-3.5 py-2.5 text-sm text-[#111318] placeholder-[#8c93a0] outline-none transition focus:border-[#0084FF] focus:bg-white focus:ring-2 focus:ring-[#0084FF]/15 dark:border-white/10 dark:bg-[#141518] dark:text-white dark:focus:border-[#0084FF] dark:focus:bg-[#181a1f]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#525866] dark:text-[#a1a7b3]">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ayesha@demo.com"
                      className="w-full rounded-xl border border-black/10 bg-[#f8f9fb] px-3.5 py-2.5 text-sm text-[#111318] placeholder-[#8c93a0] outline-none transition focus:border-[#0084FF] focus:bg-white focus:ring-2 focus:ring-[#0084FF]/15 dark:border-white/10 dark:bg-[#141518] dark:text-white dark:focus:border-[#0084FF] dark:focus:bg-[#181a1f]"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#525866] dark:text-[#a1a7b3]">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter password'}
                  className="w-full rounded-xl border border-black/10 bg-[#f8f9fb] px-3.5 py-2.5 pr-10 text-sm text-[#111318] placeholder-[#8c93a0] outline-none transition focus:border-[#0084FF] focus:bg-white focus:ring-2 focus:ring-[#0084FF]/15 dark:border-white/10 dark:bg-[#141518] dark:text-white dark:focus:border-[#0084FF] dark:focus:bg-[#181a1f]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[#767d8a] hover:text-[#111318] dark:hover:text-white"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-xl bg-[#0084FF] py-2.5 text-sm font-semibold text-white transition hover:bg-[#0073e6] active:scale-[0.99] disabled:opacity-60"
            >
              {isLoading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          {/* Compact demo accounts on mobile */}
          <div className="mt-5 border-t border-black/8 pt-4 md:hidden dark:border-white/8">
            <p className="mb-2 text-center text-xs text-[#767d8a]">
              Sample accounts (Password: Password123!)
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className="rounded-lg border border-black/8 bg-[#f8f9fb] px-3 py-1 text-xs font-medium text-[#111318] hover:border-[#0084FF]/50 dark:border-white/10 dark:bg-[#222428] dark:text-[#eceef2]"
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

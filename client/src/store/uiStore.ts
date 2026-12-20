import { create } from 'zustand';

const DARK_MODE_KEY = 'messenger_dark_mode';

function readInitialDarkMode(): boolean {
  try {
    const saved = localStorage.getItem(DARK_MODE_KEY);
    if (saved !== null) return saved === 'true';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  } catch {
    return false;
  }
}

function applyDarkClass(isDark: boolean): void {
  const root = document.documentElement;
  if (isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

interface UiState {
  darkMode: boolean;
  showInfoDrawer: boolean;
  showSearchInChat: boolean;
  activeTab: 'inbox' | 'archived';
  mobileView: 'sidebar' | 'chat';
  activeModal: null | 'new-chat' | 'new-group' | 'profile' | 'theme' | 'nicknames';
  lightboxUrl: string | null;
  toastMessage: string | null;

  toggleDarkMode: () => void;
  toggleInfoDrawer: () => void;
  setShowInfoDrawer: (show: boolean) => void;
  toggleSearchInChat: () => void;
  setShowSearchInChat: (show: boolean) => void;
  setActiveTab: (tab: 'inbox' | 'archived') => void;
  setMobileView: (view: 'sidebar' | 'chat') => void;
  setActiveModal: (modal: UiState['activeModal']) => void;
  setLightboxUrl: (url: string | null) => void;
  showToast: (message: string) => void;
  clearToast: () => void;
}

const initialDark = typeof window !== 'undefined' ? readInitialDarkMode() : false;
if (typeof document !== 'undefined') {
  applyDarkClass(initialDark);
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

export const useUiStore = create<UiState>((set) => ({
  darkMode: initialDark,
  showInfoDrawer: true,
  showSearchInChat: false,
  activeTab: 'inbox',
  mobileView: 'sidebar',
  activeModal: null,
  lightboxUrl: null,
  toastMessage: null,

  toggleDarkMode: () =>
    set((state) => {
      const next = !state.darkMode;
      applyDarkClass(next);
      try {
        localStorage.setItem(DARK_MODE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return { darkMode: next };
    }),

  toggleInfoDrawer: () => set((state) => ({ showInfoDrawer: !state.showInfoDrawer })),
  setShowInfoDrawer: (show) => set({ showInfoDrawer: show }),
  toggleSearchInChat: () => set((state) => ({ showSearchInChat: !state.showSearchInChat })),
  setShowSearchInChat: (show) => set({ showSearchInChat: show }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  setMobileView: (view) => set({ mobileView: view }),
  setActiveModal: (modal) => set({ activeModal: modal }),
  setLightboxUrl: (url) => set({ lightboxUrl: url }),
  showToast: (message) => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toastMessage: message });
    toastTimer = setTimeout(() => {
      set({ toastMessage: null });
    }, 3200);
  },
  clearToast: () => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toastMessage: null });
  },
}));

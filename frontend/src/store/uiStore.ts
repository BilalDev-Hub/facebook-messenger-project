import { create } from 'zustand';
import type { MessageDTO } from '@messenger/shared';

const DARK_MODE_KEY = 'messenger_dark_mode';
const SOUND_KEY = 'messenger_sound_enabled';
const DESKTOP_NOTIF_KEY = 'messenger_desktop_notifications';

function readBool(key: string, fallback: boolean): boolean {
  try {
    const saved = localStorage.getItem(key);
    if (saved !== null) return saved === 'true';
    return fallback;
  } catch {
    return fallback;
  }
}

function writeBool(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Ignore storage errors
  }
}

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
  soundEnabled: boolean;
  desktopNotificationsEnabled: boolean;
  showInfoDrawer: boolean;
  showSearchInChat: boolean;
  activeTab: 'inbox' | 'people' | 'archived';
  mobileView: 'sidebar' | 'chat';
  activeModal: null | 'new-chat' | 'new-group' | 'profile' | 'theme' | 'nicknames' | 'share';
  forwardingMessage: MessageDTO | null;
  lightboxUrl: string | null;
  toastMessage: string | null;

  toggleDarkMode: () => void;
  toggleSound: () => void;
  setDesktopNotificationsEnabled: (enabled: boolean) => void;
  toggleInfoDrawer: () => void;
  setShowInfoDrawer: (show: boolean) => void;
  toggleSearchInChat: () => void;
  setShowSearchInChat: (show: boolean) => void;
  setActiveTab: (tab: 'inbox' | 'people' | 'archived') => void;
  setMobileView: (view: 'sidebar' | 'chat') => void;
  setActiveModal: (modal: UiState['activeModal']) => void;
  setForwardingMessage: (message: MessageDTO | null) => void;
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
  soundEnabled: typeof window !== 'undefined' ? readBool(SOUND_KEY, true) : true,
  desktopNotificationsEnabled:
    typeof window !== 'undefined' ? readBool(DESKTOP_NOTIF_KEY, false) : false,
  showInfoDrawer: typeof window !== 'undefined' ? window.innerWidth >= 1280 : true,
  showSearchInChat: false,
  activeTab: 'inbox',
  mobileView: 'sidebar',
  activeModal: null,
  forwardingMessage: null,
  lightboxUrl: null,
  toastMessage: null,

  toggleDarkMode: () =>
    set((state) => {
      const next = !state.darkMode;
      applyDarkClass(next);
      writeBool(DARK_MODE_KEY, next);
      return { darkMode: next };
    }),

  toggleSound: () =>
    set((state) => {
      const next = !state.soundEnabled;
      writeBool(SOUND_KEY, next);
      return { soundEnabled: next };
    }),

  setDesktopNotificationsEnabled: (enabled) => {
    writeBool(DESKTOP_NOTIF_KEY, enabled);
    set({ desktopNotificationsEnabled: enabled });
  },

  toggleInfoDrawer: () => set((state) => ({ showInfoDrawer: !state.showInfoDrawer })),
  setShowInfoDrawer: (show) => set({ showInfoDrawer: show }),
  toggleSearchInChat: () => set((state) => ({ showSearchInChat: !state.showSearchInChat })),
  setShowSearchInChat: (show) => set({ showSearchInChat: show }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  setMobileView: (view) => set({ mobileView: view }),
  setActiveModal: (modal) => set({ activeModal: modal }),
  setForwardingMessage: (forwardingMessage) => set({ forwardingMessage }),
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

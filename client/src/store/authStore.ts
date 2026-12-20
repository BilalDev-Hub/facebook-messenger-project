import { create } from 'zustand';
import type { UserDTO } from '@messenger/shared';
import { configureApiClient } from '../api/client';
import { authApi, userApi } from '../api/endpoints';
import { disconnectSocket } from '../socket/socketClient';

interface AuthState {
  user: UserDTO | null;
  accessToken: string | null;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;

  initialize: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<void>;
  register: (payload: {
    email: string;
    username: string;
    displayName: string;
    password: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<string | null>;
  updateProfile: (payload: {
    displayName?: string;
    bio?: string | null;
    avatarUrl?: string | null;
    showActiveStatus?: boolean;
  }) => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isInitialized: false,
  isLoading: false,
  error: null,

  initialize: async () => {
    try {
      const res = await authApi.refresh();
      set({ user: res.user, accessToken: res.accessToken, isInitialized: true, error: null });
    } catch {
      set({ user: null, accessToken: null, isInitialized: true });
    }
  },

  refreshSession: async () => {
    try {
      const res = await authApi.refresh();
      set({ user: res.user, accessToken: res.accessToken });
      return res.accessToken;
    } catch {
      disconnectSocket();
      set({ user: null, accessToken: null });
      return null;
    }
  },

  login: async (identifier, password) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authApi.login({ identifier, password });
      set({ user: res.user, accessToken: res.accessToken, isLoading: false, error: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed.';
      set({ isLoading: false, error: message });
      throw err;
    }
  },

  register: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authApi.register(payload);
      set({ user: res.user, accessToken: res.accessToken, isLoading: false, error: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Registration failed.';
      set({ isLoading: false, error: message });
      throw err;
    }
  },

  logout: async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session regardless of server response
    }
    disconnectSocket();
    set({ user: null, accessToken: null, error: null });
  },

  updateProfile: async (payload) => {
    const res = await userApi.updateMe(payload);
    set({ user: res.user });
  },

  clearError: () => set({ error: null }),
}));

// Wire API client token getter & silent refresh
configureApiClient(
  () => useAuthStore.getState().accessToken,
  () => useAuthStore.getState().refreshSession(),
);

// Keep unused `get` linter happy if needed
void useAuthStore;

import { useEffect } from 'react';
import { userApi } from './api/endpoints';
import { AuthView } from './components/auth/AuthView';
import { MessengerLogo } from './components/common/MessengerLogo';
import { MessengerLayout } from './components/layout/MessengerLayout';
import { useAuthStore } from './store/authStore';
import { useChatStore } from './store/chatStore';
import { useUiStore } from './store/uiStore';

const PENDING_CHAT_KEY = 'messenger_pending_chat';

export function App() {
  const { user, accessToken, isInitialized, initialize } = useAuthStore();
  const bindSocketAndLoad = useChatStore((s) => s.bindSocketAndLoad);
  const startDirectChat = useChatStore((s) => s.startDirectChat);
  const setMobileView = useUiStore((s) => s.setMobileView);
  const setActiveTab = useUiStore((s) => s.setActiveTab);
  const showToast = useUiStore((s) => s.showToast);

  // Capture ?chat=<username> invite parameter across login/registration
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const chatUsername = params.get('chat')?.trim();
    if (chatUsername) {
      try {
        sessionStorage.setItem(PENDING_CHAT_KEY, chatUsername);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    if (!user || !accessToken) return;

    void bindSocketAndLoad(user.id, accessToken).then(async () => {
      let pending: string | null = null;
      try {
        pending = sessionStorage.getItem(PENDING_CHAT_KEY);
        if (pending) sessionStorage.removeItem(PENDING_CHAT_KEY);
      } catch {
        pending = null;
      }

      if (!pending) return;

      // Clear ?chat= from URL cleanly
      const url = new URL(window.location.href);
      if (url.searchParams.has('chat')) {
        url.searchParams.delete('chat');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }

      try {
        const { user: target } = await userApi.findByUsername(pending);
        await startDirectChat(target.id);
        setActiveTab('inbox');
        setMobileView('chat');
        showToast(`Opened chat with ${target.displayName}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to open invite link.');
      }
    });
  }, [user, accessToken, bindSocketAndLoad, startDirectChat, setActiveTab, setMobileView, showToast]);

  if (!isInitialized) {
    return (
      <div className="flex h-[100dvh] w-full flex-col items-center justify-center bg-[#f6f7f9] dark:bg-[#141518]">
        <MessengerLogo size={54} />
        <p className="mt-4 text-sm font-medium text-[#525866] dark:text-[#a1a7b3]">
          Loading Messenger...
        </p>
      </div>
    );
  }

  return user ? <MessengerLayout /> : <AuthView />;
}

export default App;

import { useEffect } from 'react';
import { AuthView } from './components/auth/AuthView';
import { MessengerLogo } from './components/common/MessengerLogo';
import { MessengerLayout } from './components/layout/MessengerLayout';
import { useAuthStore } from './store/authStore';
import { useChatStore } from './store/chatStore';

export function App() {
  const { user, accessToken, isInitialized, initialize } = useAuthStore();
  const bindSocketAndLoad = useChatStore((s) => s.bindSocketAndLoad);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    if (user && accessToken) {
      void bindSocketAndLoad(user.id, accessToken);
    }
  }, [user, accessToken, bindSocketAndLoad]);

  if (!isInitialized) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-white dark:bg-[#1c1e21]">
        <MessengerLogo size={60} />
        <p className="mt-4 text-sm font-medium text-slate-500 dark:text-slate-400">
          Loading Messenger...
        </p>
      </div>
    );
  }

  return user ? <MessengerLayout /> : <AuthView />;
}

export default App;

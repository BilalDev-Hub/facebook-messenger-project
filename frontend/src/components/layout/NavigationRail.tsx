import { Archive, MessageCircle, Moon, Share2, Sun, User, Users } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useChatStore } from '../../store/chatStore';
import { useUiStore } from '../../store/uiStore';
import { Avatar } from '../common/Avatar';
import { MessengerLogo } from '../common/MessengerLogo';

export function NavigationRail() {
  const user = useAuthStore((s) => s.user);
  const { conversations, archivedConversations, activeUsers } = useChatStore();
  const { darkMode, toggleDarkMode, activeTab, setActiveTab, setActiveModal, setMobileView } =
    useUiStore();

  if (!user) return null;

  const totalUnread = conversations.reduce((sum, c) => sum + c.unreadCount, 0);
  const activeCount = activeUsers.length;
  const archivedCount = archivedConversations.length;

  const navItems: Array<{
    id: 'inbox' | 'people' | 'archived';
    label: string;
    icon: typeof MessageCircle;
    badge?: number;
    dot?: boolean;
  }> = [
    { id: 'inbox', label: 'Chats', icon: MessageCircle, badge: totalUnread },
    { id: 'people', label: 'People', icon: Users, dot: activeCount > 0 },
    { id: 'archived', label: 'Archived', icon: Archive, badge: archivedCount },
  ];

  const handleTab = (id: 'inbox' | 'people' | 'archived') => {
    setActiveTab(id);
    setMobileView('sidebar');
  };

  return (
    <>
      {/* Desktop Left Navigation Rail (md+) */}
      <nav
        aria-label="Primary navigation"
        className="hidden h-full w-[64px] shrink-0 flex-col items-center justify-between border-r border-black/8 bg-white py-3.5 md:flex dark:border-white/8 dark:bg-[#16171a]"
      >
        <div className="flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={() => handleTab('inbox')}
            className="rounded-xl p-1 transition hover:opacity-90"
            title="Messenger"
            aria-label="Messenger home"
          >
            <MessengerLogo size={32} />
          </button>

          <div className="flex flex-col items-center gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTab(item.id)}
                  title={item.label}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative flex h-11 w-11 items-center justify-center rounded-xl transition ${
                    isActive
                      ? 'bg-[#0084FF]/12 text-[#0084FF] dark:bg-[#0084FF]/20 dark:text-[#4ea8ff]'
                      : 'text-[#525866] hover:bg-[#f2f4f7] hover:text-[#111318] dark:text-[#8c93a0] dark:hover:bg-[#25272c] dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-[21px] w-[21px]" strokeWidth={isActive ? 2.1 : 1.75} />
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#e41e3f] px-1 text-[10px] font-bold text-white tabular-nums ring-2 ring-white dark:ring-[#16171a]">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                  {item.dot && (
                    <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#16171a]" />
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setActiveModal('share')}
              title="Share invite link"
              aria-label="Share invite link"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-[#525866] transition hover:bg-[#f2f4f7] hover:text-[#111318] dark:text-[#8c93a0] dark:hover:bg-[#25272c] dark:hover:text-white"
            >
              <Share2 className="h-[19px] w-[19px]" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={toggleDarkMode}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#525866] transition hover:bg-[#f2f4f7] hover:text-[#111318] dark:text-[#8c93a0] dark:hover:bg-[#25272c] dark:hover:text-white"
          >
            {darkMode ? (
              <Sun className="h-[19px] w-[19px]" strokeWidth={1.75} />
            ) : (
              <Moon className="h-[19px] w-[19px]" strokeWidth={1.75} />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('profile')}
            title={`${user.displayName} — Profile & settings`}
            aria-label="Profile & settings"
            className="rounded-full ring-2 ring-transparent transition hover:ring-[#0084FF]/50"
          >
            <Avatar name={user.displayName} src={user.avatarUrl} size="md" isOnline />
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Tab Bar (< md) */}
      <nav
        aria-label="Mobile navigation"
        className="pb-safe flex w-full shrink-0 items-center justify-around border-t border-black/8 bg-white pt-1.5 md:hidden dark:border-white/8 dark:bg-[#1b1c1f]"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTab(item.id)}
              className={`relative flex min-w-[56px] flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                isActive
                  ? 'text-[#0084FF] dark:text-[#4ea8ff]'
                  : 'text-[#525866] dark:text-[#8c93a0]'
              }`}
            >
              <span className="relative">
                <Icon className="h-[22px] w-[22px]" strokeWidth={isActive ? 2.1 : 1.75} />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#e41e3f] px-1 text-[9px] font-bold text-white tabular-nums">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
                {item.dot && (
                  <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#1b1c1f]" />
                )}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setActiveModal('share')}
          className="flex min-w-[56px] flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium text-[#525866] dark:text-[#8c93a0]"
        >
          <Share2 className="h-[21px] w-[21px]" strokeWidth={1.75} />
          <span>Invite</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveModal('profile')}
          className="flex min-w-[56px] flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium text-[#525866] dark:text-[#8c93a0]"
        >
          <User className="h-[21px] w-[21px]" strokeWidth={1.75} />
          <span>Profile</span>
        </button>
      </nav>
    </>
  );
}

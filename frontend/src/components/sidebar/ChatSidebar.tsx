import { useEffect, useState } from 'react';
import {
  Archive,
  Inbox,
  Moon,
  Search,
  SquarePen,
  Sun,
  Users,
  X,
} from 'lucide-react';
import type { PublicUserDTO } from '@messenger/shared';
import { userApi } from '../../api/endpoints';
import { useAuthStore } from '../../store/authStore';
import { useChatStore } from '../../store/chatStore';
import { useUiStore } from '../../store/uiStore';
import { getConversationTitle } from '../../utils/format';
import { Avatar } from '../common/Avatar';
import { ConversationItem } from './ConversationItem';

export function ChatSidebar() {
  const user = useAuthStore((s) => s.user);
  const {
    conversations,
    archivedConversations,
    activeUsers,
    activeConversationId,
    typingByConv,
    selectConversation,
    startDirectChat,
  } = useChatStore();
  const {
    darkMode,
    toggleDarkMode,
    activeTab,
    setActiveTab,
    setActiveModal,
    setMobileView,
    showToast,
  } = useUiStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [userResults, setUserResults] = useState<PublicUserDTO[]>([]);
  const [isSearchingUsers, setIsSearchingUsers] = useState(false);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setUserResults([]);
      return;
    }

    const timer = setTimeout(() => {
      setIsSearchingUsers(true);
      void userApi
        .search(trimmed)
        .then((res) => setUserResults(res.users))
        .catch(() => setUserResults([]))
        .finally(() => setIsSearchingUsers(false));
    }, 220);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  if (!user) return null;

  const list = activeTab === 'inbox' ? conversations : archivedConversations;
  const trimmed = searchQuery.trim().toLowerCase();
  const filteredConversations = trimmed
    ? list.filter((c) => getConversationTitle(c, user.id).toLowerCase().includes(trimmed))
    : list;

  const handleSelectConversation = async (id: string) => {
    await selectConversation(id);
    setMobileView('chat');
  };

  const handleStartDirect = async (targetUserId: string) => {
    try {
      await startDirectChat(targetUserId);
      setSearchQuery('');
      setActiveTab('inbox');
      setMobileView('chat');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to start chat.');
    }
  };

  return (
    <aside className="flex h-full w-full flex-col border-r border-slate-200 bg-white md:w-80 lg:w-[340px] dark:border-[#3e4042] dark:bg-[#242526]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-3.5 pb-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveModal('profile')}
            className="rounded-full ring-2 ring-transparent transition hover:ring-blue-500/40"
            title="Profile & settings"
          >
            <Avatar name={user.displayName} src={user.avatarUrl} size="md" isOnline />
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Chats
          </h1>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleDarkMode}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200 dark:bg-[#3a3b3c] dark:text-slate-200 dark:hover:bg-[#4e4f50]"
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('new-group')}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200 dark:bg-[#3a3b3c] dark:text-slate-200 dark:hover:bg-[#4e4f50]"
            title="Create group chat"
          >
            <Users className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('new-chat')}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200 dark:bg-[#3a3b3c] dark:text-slate-200 dark:hover:bg-[#4e4f50]"
            title="New message"
          >
            <SquarePen className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="px-3.5 py-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Messenger or people..."
            className="w-full rounded-full bg-slate-100 py-2 pr-8 pl-10 text-sm text-slate-900 placeholder-slate-500 outline-none transition focus:ring-2 focus:ring-blue-500/30 dark:bg-[#3a3b3c] dark:text-white dark:placeholder-slate-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Inbox / Archived Tabs */}
      {!searchQuery && (
        <div className="flex gap-1.5 px-3.5 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('inbox')}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === 'inbox'
                ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-[#3a3b3c]'
            }`}
          >
            <Inbox className="h-3.5 w-3.5" />
            Inbox
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('archived')}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === 'archived'
                ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-[#3a3b3c]'
            }`}
          >
            <Archive className="h-3.5 w-3.5" />
            Archived
            {archivedConversations.length > 0 && (
              <span className="rounded-full bg-slate-200 px-1.5 text-[10px] dark:bg-[#4e4f50]">
                {archivedConversations.length}
              </span>
            )}
          </button>
        </div>
      )}

      {/* Active Now Strip */}
      {!searchQuery && activeUsers.length > 0 && (
        <div className="border-b border-slate-100 px-3.5 pb-3 dark:border-[#3e4042]">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Active Now
          </p>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {activeUsers.map((person) => (
              <button
                key={person.id}
                type="button"
                onClick={() => void handleStartDirect(person.id)}
                className="flex w-12 shrink-0 flex-col items-center gap-1 text-center"
              >
                <Avatar name={person.displayName} src={person.avatarUrl} size="md" isOnline />
                <span className="w-full truncate text-[11px] text-slate-600 dark:text-slate-300">
                  {person.displayName.split(' ')[0]}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Conversation List / Search Results */}
      <div className="flex-1 overflow-y-auto px-2 py-2">
        {searchQuery ? (
          <div className="space-y-3">
            {filteredConversations.length > 0 && (
              <div>
                <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Chats
                </p>
                <div className="space-y-0.5">
                  {filteredConversations.map((conv) => (
                    <ConversationItem
                      key={conv.id}
                      conversation={conv}
                      currentUserId={user.id}
                      isActive={conv.id === activeConversationId}
                      isTyping={(typingByConv[conv.id]?.length ?? 0) > 0}
                      onSelect={() => void handleSelectConversation(conv.id)}
                    />
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                People
              </p>
              {isSearchingUsers ? (
                <p className="px-2.5 py-2 text-xs text-slate-400">Searching...</p>
              ) : userResults.length === 0 ? (
                <p className="px-2.5 py-2 text-xs text-slate-400">No people found.</p>
              ) : (
                <div className="space-y-0.5">
                  {userResults.map((person) => (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => void handleStartDirect(person.id)}
                      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-slate-100 dark:hover:bg-[#3a3b3c]"
                    >
                      <Avatar
                        name={person.displayName}
                        src={person.avatarUrl}
                        size="md"
                        isOnline={person.isOnline}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                          {person.displayName}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          @{person.username}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center px-6 text-center">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {activeTab === 'archived' ? 'No archived chats' : 'No conversations yet'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {activeTab === 'archived'
                ? 'Chats you archive will appear here.'
                : 'Search for someone or click the compose icon to start messaging.'}
            </p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {filteredConversations.map((conv) => (
              <ConversationItem
                key={conv.id}
                conversation={conv}
                currentUserId={user.id}
                isActive={conv.id === activeConversationId}
                isTyping={(typingByConv[conv.id]?.length ?? 0) > 0}
                onSelect={() => void handleSelectConversation(conv.id)}
              />
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}

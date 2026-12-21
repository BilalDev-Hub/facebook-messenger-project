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
    <aside className="flex h-full w-full flex-col border-r border-black/8 bg-white md:w-80 lg:w-[336px] dark:border-white/8 dark:bg-[#1b1c1f]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-3.5 pb-2.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveModal('profile')}
            className="rounded-full ring-2 ring-transparent transition hover:ring-[#0084FF]/40"
            title="Profile & settings"
          >
            <Avatar name={user.displayName} src={user.avatarUrl} size="md" isOnline />
          </button>
          <h1 className="text-[22px] font-bold tracking-tight text-[#111318] dark:text-white">
            Chats
          </h1>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleDarkMode}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[#525866] transition hover:border-black/8 hover:bg-[#f2f4f7] hover:text-[#111318] dark:text-[#a1a7b3] dark:hover:border-white/8 dark:hover:bg-[#25272c] dark:hover:text-white"
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? (
              <Sun className="h-[17px] w-[17px]" strokeWidth={1.75} />
            ) : (
              <Moon className="h-[17px] w-[17px]" strokeWidth={1.75} />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('new-group')}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[#525866] transition hover:border-black/8 hover:bg-[#f2f4f7] hover:text-[#111318] dark:text-[#a1a7b3] dark:hover:border-white/8 dark:hover:bg-[#25272c] dark:hover:text-white"
            title="Create group chat"
          >
            <Users className="h-[17px] w-[17px]" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('new-chat')}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[#525866] transition hover:border-black/8 hover:bg-[#f2f4f7] hover:text-[#111318] dark:text-[#a1a7b3] dark:hover:border-white/8 dark:hover:bg-[#25272c] dark:hover:text-white"
            title="New message"
          >
            <SquarePen className="h-[17px] w-[17px]" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="px-3.5 pb-2.5">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#767d8a]"
            strokeWidth={1.75}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats or people"
            className="w-full rounded-xl border border-black/6 bg-[#f2f4f7] py-2 pr-8 pl-9 text-[13.5px] text-[#111318] placeholder-[#767d8a] outline-none transition focus:border-[#0084FF]/50 focus:bg-white focus:ring-2 focus:ring-[#0084FF]/12 dark:border-white/6 dark:bg-[#141518] dark:text-white dark:placeholder-[#7b818e] dark:focus:border-[#0084FF]/60"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-[#767d8a] hover:text-[#111318] dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>

      {/* Inbox / Archived Tabs */}
      {!searchQuery && (
        <div className="px-3.5 pb-2.5">
          <div className="grid grid-cols-2 rounded-xl border border-black/6 bg-[#f2f4f7] p-0.5 dark:border-white/6 dark:bg-[#141518]">
            <button
              type="button"
              onClick={() => setActiveTab('inbox')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                activeTab === 'inbox'
                  ? 'bg-white text-[#111318] shadow-xs dark:bg-[#25272c] dark:text-white'
                  : 'text-[#525866] hover:text-[#111318] dark:text-[#8c93a0] dark:hover:text-white'
              }`}
            >
              <Inbox className="h-3.5 w-3.5" strokeWidth={1.75} />
              Inbox
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('archived')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                activeTab === 'archived'
                  ? 'bg-white text-[#111318] shadow-xs dark:bg-[#25272c] dark:text-white'
                  : 'text-[#525866] hover:text-[#111318] dark:text-[#8c93a0] dark:hover:text-white'
              }`}
            >
              <Archive className="h-3.5 w-3.5" strokeWidth={1.75} />
              Archived
              {archivedConversations.length > 0 && (
                <span className="rounded-md bg-black/8 px-1.5 text-[10px] tabular-nums dark:bg-white/12">
                  {archivedConversations.length}
                </span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Active Now Strip */}
      {!searchQuery && activeUsers.length > 0 && (
        <div className="border-b border-black/8 px-3.5 pb-3 dark:border-white/8">
          <p className="mb-2 text-xs font-medium text-[#767d8a] dark:text-[#7b818e]">Active now</p>
          <div className="flex gap-3 overflow-x-auto pb-0.5">
            {activeUsers.map((person) => (
              <button
                key={person.id}
                type="button"
                onClick={() => void handleStartDirect(person.id)}
                className="flex w-12 shrink-0 flex-col items-center gap-1 text-center transition hover:opacity-85"
              >
                <Avatar name={person.displayName} src={person.avatarUrl} size="md" isOnline />
                <span className="w-full truncate text-[11px] font-medium text-[#525866] dark:text-[#a1a7b3]">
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

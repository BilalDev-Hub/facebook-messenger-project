import { useEffect, useState } from 'react';
import { MessageCircle, Search, Share2 } from 'lucide-react';
import type { PublicUserDTO } from '@messenger/shared';
import { userApi } from '../../api/endpoints';
import { useChatStore } from '../../store/chatStore';
import { useUiStore } from '../../store/uiStore';
import { formatLastSeen } from '../../utils/format';
import { Avatar } from '../common/Avatar';

export function PeoplePanel() {
  const { activeUsers, startDirectChat } = useChatStore();
  const { setActiveTab, setMobileView, setActiveModal, showToast } = useUiStore();

  const [query, setQuery] = useState('');
  const [directory, setDirectory] = useState<PublicUserDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(true);
      void userApi
        .search(query.trim())
        .then((res) => setDirectory(res.users))
        .catch(() => setDirectory([]))
        .finally(() => setIsLoading(false));
    }, 180);
    return () => clearTimeout(timer);
  }, [query]);

  const handleOpenChat = async (targetUserId: string) => {
    try {
      await startDirectChat(targetUserId);
      setActiveTab('inbox');
      setMobileView('chat');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to start chat.');
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Search people */}
      <div className="px-3.5 pb-2.5">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#767d8a]"
            strokeWidth={1.75}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find people by name or @username"
            className="w-full rounded-xl border border-black/6 bg-[#f2f4f7] py-2 pr-3 pl-9 text-[13.5px] text-[#111318] placeholder-[#767d8a] outline-none transition focus:border-[#0084FF]/50 focus:bg-white focus:ring-2 focus:ring-[#0084FF]/12 dark:border-white/6 dark:bg-[#141518] dark:text-white dark:placeholder-[#7b818e] dark:focus:border-[#0084FF]/60 dark:focus:bg-[#181a1f]"
          />
        </div>
      </div>

      {/* Share invite card */}
      <div className="px-3.5 pb-3">
        <button
          type="button"
          onClick={() => setActiveModal('share')}
          className="flex w-full items-center gap-3 rounded-xl border border-[#0084FF]/20 bg-[#0084FF]/[0.06] px-3 py-2.5 text-left transition hover:bg-[#0084FF]/[0.1] dark:border-[#0084FF]/30 dark:bg-[#0084FF]/[0.12]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0084FF] text-white">
            <Share2 className="h-4 w-4" strokeWidth={2} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-semibold text-[#111318] dark:text-white">
              Invite someone anywhere
            </p>
            <p className="truncate text-xs text-[#525866] dark:text-[#a1a7b3]">
              Share your link or connect by username
            </p>
          </div>
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {/* Active now section */}
        {!query.trim() && activeUsers.length > 0 && (
          <div className="mb-3">
            <p className="px-2.5 pb-1.5 text-xs font-medium text-[#767d8a] dark:text-[#7b818e]">
              Active now ({activeUsers.length})
            </p>
            <div className="space-y-0.5">
              {activeUsers.map((person) => (
                <button
                  key={`active-${person.id}`}
                  type="button"
                  onClick={() => void handleOpenChat(person.id)}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-[#f2f4f7] dark:hover:bg-[#25272c]"
                >
                  <Avatar name={person.displayName} src={person.avatarUrl} size="md" isOnline />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-[#111318] dark:text-white">
                      {person.displayName}
                    </p>
                    <p className="truncate text-xs text-emerald-600 dark:text-emerald-400">
                      Active now
                    </p>
                  </div>
                  <MessageCircle className="h-4 w-4 shrink-0 text-[#767d8a]" strokeWidth={1.75} />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Directory */}
        <div>
          <p className="px-2.5 pb-1.5 text-xs font-medium text-[#767d8a] dark:text-[#7b818e]">
            {query.trim() ? 'Search results' : 'All people'}
          </p>
          {isLoading ? (
            <p className="px-2.5 py-4 text-center text-xs text-[#767d8a]">Loading people...</p>
          ) : directory.length === 0 ? (
            <p className="px-2.5 py-4 text-center text-xs text-[#767d8a]">No users found.</p>
          ) : (
            <div className="space-y-0.5">
              {directory.map((person) => (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => void handleOpenChat(person.id)}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-[#f2f4f7] dark:hover:bg-[#25272c]"
                >
                  <Avatar
                    name={person.displayName}
                    src={person.avatarUrl}
                    size="md"
                    isOnline={person.isOnline}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium text-[#111318] dark:text-white">
                      {person.displayName}
                    </p>
                    <p className="truncate text-xs text-[#767d8a] dark:text-[#8c93a0]">
                      @{person.username} · {formatLastSeen(person.lastSeenAt, person.isOnline)}
                    </p>
                  </div>
                  <MessageCircle className="h-4 w-4 shrink-0 text-[#767d8a]" strokeWidth={1.75} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

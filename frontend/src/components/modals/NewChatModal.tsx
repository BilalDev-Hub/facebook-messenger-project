import { useEffect, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import type { PublicUserDTO } from '@messenger/shared';
import { userApi } from '../../api/endpoints';
import { useChatStore } from '../../store/chatStore';
import { useUiStore } from '../../store/uiStore';
import { Avatar } from '../common/Avatar';

interface NewChatModalProps {
  mode: 'direct' | 'group';
  onClose: () => void;
}

export function NewChatModal({ mode, onClose }: NewChatModalProps) {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<PublicUserDTO[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { startDirectChat, createGroupChat } = useChatStore();
  const { setActiveTab, setMobileView, showToast } = useUiStore();

  useEffect(() => {
    const timer = setTimeout(() => {
      void userApi
        .search(query)
        .then((res) => setUsers(res.users))
        .catch(() => setUsers([]));
    }, 180);
    return () => clearTimeout(timer);
  }, [query]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleDirect = async (targetUserId: string) => {
    setIsSubmitting(true);
    try {
      await startDirectChat(targetUserId);
      setActiveTab('inbox');
      setMobileView('chat');
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to start conversation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim() || selectedIds.length === 0) return;
    setIsSubmitting(true);
    try {
      await createGroupChat(groupName.trim(), selectedIds);
      setActiveTab('inbox');
      setMobileView('chat');
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to create group.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-[#242526]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {mode === 'group' ? 'New Group Chat' : 'New Message'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-[#3a3b3c] dark:text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {mode === 'group' && (
          <div className="mb-3">
            <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Group Name
            </label>
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="e.g., Study Group"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-[#3e4042] dark:bg-[#3a3b3c] dark:text-white"
            />
          </div>
        )}

        <div className="relative mb-3">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people by name or username..."
            className="w-full rounded-full bg-slate-100 py-2 pr-4 pl-10 text-sm text-slate-900 outline-none dark:bg-[#3a3b3c] dark:text-white"
          />
        </div>

        <div className="max-h-64 space-y-1 overflow-y-auto pr-1">
          {users.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">No users found.</p>
          ) : (
            users.map((person) => {
              const isSelected = selectedIds.includes(person.id);
              return (
                <button
                  key={person.id}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() =>
                    mode === 'group' ? toggleSelect(person.id) : void handleDirect(person.id)
                  }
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
                  {mode === 'group' && (
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        isSelected
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3" />}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {mode === 'group' && (
          <button
            type="button"
            disabled={isSubmitting || !groupName.trim() || selectedIds.length === 0}
            onClick={() => void handleCreateGroup()}
            className="mt-4 w-full rounded-xl bg-[#0084FF] py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:opacity-50"
          >
            {isSubmitting ? 'Creating...' : `Create Group (${selectedIds.length} selected)`}
          </button>
        )}
      </div>
    </div>
  );
}

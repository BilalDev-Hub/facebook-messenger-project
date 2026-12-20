import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { MessageDTO } from '@messenger/shared';
import { conversationApi } from '../../api/endpoints';
import { useUiStore } from '../../store/uiStore';
import { formatMessageTime } from '../../utils/format';

interface SearchInChatPanelProps {
  conversationId: string;
}

export function SearchInChatPanel({ conversationId }: SearchInChatPanelProps) {
  const setShowSearchInChat = useUiStore((s) => s.setShowSearchInChat);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MessageDTO[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }

    const timer = setTimeout(() => {
      setIsLoading(true);
      void conversationApi
        .listMessages(conversationId, { q: trimmed, limit: 25 })
        .then((res) => setResults(res.messages))
        .catch(() => setResults([]))
        .finally(() => setIsLoading(false));
    }, 250);

    return () => clearTimeout(timer);
  }, [conversationId, query]);

  return (
    <div className="border-b border-slate-200 bg-slate-50/90 px-4 py-2.5 dark:border-[#3e4042] dark:bg-[#1f2023]">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search messages in this chat..."
            className="w-full rounded-full border border-slate-200 bg-white py-1.5 pr-4 pl-9 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-[#3e4042] dark:bg-[#3a3b3c] dark:text-white"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowSearchInChat(false)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200 dark:hover:bg-[#3a3b3c]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {query.trim() && (
        <div className="mt-2 max-h-44 space-y-1 overflow-y-auto pr-1">
          {isLoading ? (
            <p className="py-1 text-xs text-slate-400">Searching...</p>
          ) : results.length === 0 ? (
            <p className="py-1 text-xs text-slate-400">No matching messages found.</p>
          ) : (
            results.map((msg) => (
              <div
                key={msg.id}
                className="rounded-lg bg-white px-3 py-2 text-xs shadow-xs dark:bg-[#242526]"
              >
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {msg.sender.displayName}
                  </span>
                  <span>{formatMessageTime(msg.createdAt)}</span>
                </div>
                <p className="mt-0.5 text-slate-700 dark:text-slate-300">{msg.content}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

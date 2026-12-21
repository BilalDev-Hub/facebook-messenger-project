import type { ConversationDTO, ParticipantDTO } from '@messenger/shared';

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const AVATAR_COLORS = [
  'bg-blue-500',
  'bg-violet-500',
  'bg-pink-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-cyan-500',
  'bg-rose-500',
  'bg-indigo-500',
];

export function getAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return 'now';
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatMessageTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function formatDateDivider(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
  });
}

export function formatLastSeen(iso: string, isOnline: boolean): string {
  if (isOnline) return 'Active now';
  const rel = formatRelativeTime(iso);
  return rel ? `Active ${rel} ago` : 'Offline';
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getParticipantDisplayName(p: ParticipantDTO | undefined): string {
  if (!p) return 'Unknown';
  return p.nickname?.trim() || p.user.displayName;
}

export function getOtherParticipant(
  conversation: ConversationDTO,
  currentUserId: string,
): ParticipantDTO | undefined {
  return conversation.participants.find((p) => p.userId !== currentUserId);
}

export function getConversationTitle(conversation: ConversationDTO, currentUserId: string): string {
  if (conversation.type === 'GROUP') {
    return conversation.name || 'Group Chat';
  }
  const other = getOtherParticipant(conversation, currentUserId);
  return getParticipantDisplayName(other);
}

export function getMyParticipant(
  conversation: ConversationDTO,
  currentUserId: string,
): ParticipantDTO | undefined {
  return conversation.participants.find((p) => p.userId === currentUserId);
}

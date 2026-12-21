import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Archive,
  Ban,
  Bell,
  BellOff,
  Camera,
  ChevronDown,
  ChevronRight,
  FileText,
  Image as ImageIcon,
  LogOut,
  Palette,
  Pencil,
  Pin,
  ShieldCheck,
  Smile,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  QUICK_EMOJI_OPTIONS,
  getChatTheme,
  type ConversationDTO,
  type MessageDTO,
  type PublicUserDTO,
} from '@messenger/shared';
import { conversationApi, uploadApi, userApi } from '../../api/endpoints';
import { useChatStore } from '../../store/chatStore';
import { useUiStore } from '../../store/uiStore';
import {
  formatFileSize,
  formatLastSeen,
  getConversationTitle,
  getMyParticipant,
  getOtherParticipant,
  getParticipantDisplayName,
} from '../../utils/format';
import { Avatar } from '../common/Avatar';

interface ChatInfoDrawerProps {
  conversation: ConversationDTO;
  currentUserId: string;
}

export function ChatInfoDrawer({ conversation, currentUserId }: ChatInfoDrawerProps) {
  const { upsertConversation, removeConversation } = useChatStore();
  const { setShowInfoDrawer, setActiveModal, setLightboxUrl, showToast } = useUiStore();

  const groupAvatarInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const [openCustomize, setOpenCustomize] = useState(true);
  const [openMembers, setOpenMembers] = useState(conversation.type === 'GROUP');
  const [openMedia, setOpenMedia] = useState(false);
  const [openPrivacy, setOpenPrivacy] = useState(false);
  const [showEmojiQuick, setShowEmojiQuick] = useState(false);
  const [mediaMessages, setMediaMessages] = useState<MessageDTO[]>([]);
  const [isEditingGroupName, setIsEditingGroupName] = useState(false);
  const [groupNameDraft, setGroupNameDraft] = useState(conversation.name ?? '');
  const [addingMember, setAddingMember] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const [memberResults, setMemberResults] = useState<PublicUserDTO[]>([]);

  const theme = getChatTheme(conversation.themeId);
  const title = getConversationTitle(conversation, currentUserId);
  const myPart = getMyParticipant(conversation, currentUserId);
  const other = getOtherParticipant(conversation, currentUserId);
  const isAdmin = myPart?.role === 'ADMIN';

  useEffect(() => {
    setGroupNameDraft(conversation.name ?? '');
  }, [conversation.name]);

  useEffect(() => {
    if (!openMedia) return;
    void conversationApi
      .listMessages(conversation.id, { mediaOnly: true, limit: 40 })
      .then((res) => setMediaMessages(res.messages))
      .catch(() => setMediaMessages([]));
  }, [conversation.id, openMedia]);

  useEffect(() => {
    if (!addingMember) return;
    const timer = setTimeout(() => {
      void userApi
        .search(memberSearch)
        .then((res) => {
          const existing = new Set(conversation.participants.map((p) => p.userId));
          setMemberResults(res.users.filter((u) => !existing.has(u.id)));
        })
        .catch(() => setMemberResults([]));
    }, 200);
    return () => clearTimeout(timer);
  }, [addingMember, memberSearch, conversation.participants]);

  const togglePref = async (key: 'isMuted' | 'isPinned' | 'isArchived') => {
    try {
      const nextValue = !(myPart?.[key] ?? false);
      const res = await conversationApi.updatePreferences(conversation.id, { [key]: nextValue });
      upsertConversation(res.conversation);
      if (key === 'isArchived') {
        showToast(nextValue ? 'Chat archived.' : 'Chat moved back to Inbox.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleSetQuickEmoji = async (emoji: string) => {
    setShowEmojiQuick(false);
    try {
      const res = await conversationApi.update(conversation.id, { quickEmoji: emoji });
      upsertConversation(res.conversation);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update emoji.');
    }
  };

  const handleRenameGroup = async () => {
    const trimmed = groupNameDraft.trim();
    if (!trimmed) return;
    try {
      const res = await conversationApi.update(conversation.id, { name: trimmed });
      upsertConversation(res.conversation);
      setIsEditingGroupName(false);
      showToast('Group renamed.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to rename group.');
    }
  };

  const handleGroupAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsUploadingAvatar(true);
    try {
      const { file: uploaded } = await uploadApi.uploadFile(file);
      const res = await conversationApi.update(conversation.id, { avatarUrl: uploaded.url });
      upsertConversation(res.conversation);
      showToast('Group photo updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update group photo.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleAddMember = async (userId: string) => {
    try {
      const res = await conversationApi.addMembers(conversation.id, [userId]);
      upsertConversation(res.conversation);
      setAddingMember(false);
      setMemberSearch('');
      showToast('Member added.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add member.');
    }
  };

  const handleRemoveMember = async (targetUserId: string) => {
    try {
      const res = await conversationApi.removeMember(conversation.id, targetUserId);
      if (targetUserId === currentUserId) {
        removeConversation(conversation.id);
        showToast('You left the group.');
      } else if (res.conversation) {
        upsertConversation(res.conversation);
        showToast('Member removed.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleToggleBlock = async () => {
    if (!other) return;
    try {
      if (conversation.isBlockedByMe) {
        await userApi.unblock(other.userId);
        showToast(`${other.user.displayName} unblocked.`);
      } else {
        await userApi.block(other.userId);
        showToast(`${other.user.displayName} blocked.`);
      }
      const res = await conversationApi.getById(conversation.id);
      upsertConversation(res.conversation);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update block status.');
    }
  };

  const attachments = mediaMessages.flatMap((m) => m.attachments);
  const imageAttachments = attachments.filter((a) => a.mimeType.startsWith('image/'));
  const fileAttachments = attachments.filter((a) => !a.mimeType.startsWith('image/'));

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-l border-slate-200 bg-white lg:w-80 dark:border-[#3e4042] dark:bg-[#242526]">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-4 dark:border-[#3e4042]">
        <span className="text-sm font-semibold text-slate-900 dark:text-white">Chat Info</span>
        <button
          type="button"
          onClick={() => setShowInfoDrawer(false)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-[#3a3b3c]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5">
        {/* Profile Header */}
        <div className="flex flex-col items-center text-center">
          {conversation.type === 'GROUP' ? (
            <div className="relative">
              {conversation.avatarUrl ? (
                <Avatar name={title} src={conversation.avatarUrl} size="xl" />
              ) : (
                <div
                  className="flex h-20 w-20 items-center justify-center rounded-full text-white shadow-sm"
                  style={{ background: theme.bubbleGradient }}
                >
                  <Users className="h-9 w-9" />
                </div>
              )}
              {isAdmin && (
                <>
                  <input
                    ref={groupAvatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    className="hidden"
                    onChange={(e) => void handleGroupAvatarChange(e)}
                  />
                  <button
                    type="button"
                    disabled={isUploadingAvatar}
                    onClick={() => groupAvatarInputRef.current?.click()}
                    className="absolute right-0 bottom-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60 dark:border-[#242526]"
                    title="Change group photo"
                  >
                    <Camera className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          ) : (
            <Avatar
              name={title}
              src={other?.user.avatarUrl}
              size="xl"
              isOnline={other?.user.isOnline ?? false}
            />
          )}
          <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {conversation.type === 'GROUP'
              ? `${conversation.participants.length} participants`
              : other
                ? formatLastSeen(other.user.lastSeenAt, other.user.isOnline)
                : ''}
          </p>

          {/* Quick action buttons */}
          <div className="mt-4 flex items-center gap-4">
            <button
              type="button"
              onClick={() => void togglePref('isMuted')}
              className="flex flex-col items-center gap-1 text-xs text-slate-600 dark:text-slate-300"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-[#3a3b3c] dark:hover:bg-[#4e4f50]">
                {myPart?.isMuted ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
              </span>
              {myPart?.isMuted ? 'Unmute' : 'Mute'}
            </button>

            <button
              type="button"
              onClick={() => void togglePref('isPinned')}
              className="flex flex-col items-center gap-1 text-xs text-slate-600 dark:text-slate-300"
            >
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-full hover:bg-slate-200 dark:hover:bg-[#4e4f50] ${
                  myPart?.isPinned
                    ? 'bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400'
                    : 'bg-slate-100 dark:bg-[#3a3b3c]'
                }`}
              >
                <Pin className="h-4 w-4" />
              </span>
              {myPart?.isPinned ? 'Unpin' : 'Pin'}
            </button>

            <button
              type="button"
              onClick={() => void togglePref('isArchived')}
              className="flex flex-col items-center gap-1 text-xs text-slate-600 dark:text-slate-300"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-[#3a3b3c] dark:hover:bg-[#4e4f50]">
                <Archive className="h-4 w-4" />
              </span>
              {myPart?.isArchived ? 'Unarchive' : 'Archive'}
            </button>
          </div>
        </div>

        <div className="mt-6 space-y-1">
          {/* Customize Chat */}
          <div>
            <button
              type="button"
              onClick={() => setOpenCustomize((v) => !v)}
              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-[#3a3b3c]"
            >
              <span>Customize chat</span>
              {openCustomize ? (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronRight className="h-4 w-4 text-slate-400" />
              )}
            </button>
            {openCustomize && (
              <div className="space-y-0.5 pl-1">
                {conversation.type === 'GROUP' && isAdmin && (
                  <div className="px-2 py-1.5">
                    {isEditingGroupName ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={groupNameDraft}
                          onChange={(e) => setGroupNameDraft(e.target.value)}
                          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 outline-none focus:border-blue-500 dark:border-[#3e4042] dark:bg-[#3a3b3c] dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => void handleRenameGroup()}
                          className="rounded-lg bg-blue-600 px-2 py-1 text-xs font-medium text-white"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsEditingGroupName(true)}
                        className="flex w-full items-center gap-2.5 rounded-lg px-1 py-1.5 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#3a3b3c]"
                      >
                        <Pencil className="h-4 w-4 text-slate-500" />
                        Change chat name
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isUploadingAvatar}
                      onClick={() => groupAvatarInputRef.current?.click()}
                      className="mt-0.5 flex w-full items-center gap-2.5 rounded-lg px-1 py-1.5 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-[#3a3b3c]"
                    >
                      <Camera className="h-4 w-4 text-slate-500" />
                      {isUploadingAvatar ? 'Uploading photo...' : 'Change group photo'}
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setActiveModal('theme')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#3a3b3c]"
                >
                  <Palette className="h-4 w-4" style={{ color: theme.accent }} />
                  <span>Change theme</span>
                  <span
                    className="ml-auto h-4 w-4 rounded-full"
                    style={{ background: theme.swatch }}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => setShowEmojiQuick((v) => !v)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#3a3b3c]"
                >
                  <Smile className="h-4 w-4" style={{ color: theme.accent }} />
                  <span>Change emoji</span>
                  <span className="ml-auto text-base">{conversation.quickEmoji}</span>
                </button>
                {showEmojiQuick && (
                  <div className="mx-2 mb-1 grid grid-cols-4 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-[#3e4042] dark:bg-[#1f2023]">
                    {QUICK_EMOJI_OPTIONS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => void handleSetQuickEmoji(emoji)}
                        className="flex h-8 items-center justify-center rounded-lg text-lg hover:bg-white dark:hover:bg-[#3a3b3c]"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setActiveModal('nicknames')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#3a3b3c]"
                >
                  <Pencil className="h-4 w-4 text-slate-500" />
                  <span>Edit nicknames</span>
                </button>
              </div>
            )}
          </div>

          {/* Group Members */}
          {conversation.type === 'GROUP' && (
            <div>
              <button
                type="button"
                onClick={() => setOpenMembers((v) => !v)}
                className="flex w-full items-center justify-between rounded-xl px-2.5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-[#3a3b3c]"
              >
                <span>Chat members ({conversation.participants.length})</span>
                {openMembers ? (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                )}
              </button>
              {openMembers && (
                <div className="space-y-1 px-2">
                  {conversation.participants.map((p) => (
                    <div
                      key={p.userId}
                      className="flex items-center justify-between rounded-lg px-1.5 py-1.5 hover:bg-slate-50 dark:hover:bg-[#3a3b3c]/50"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Avatar
                          name={getParticipantDisplayName(p)}
                          src={p.user.avatarUrl}
                          size="sm"
                          isOnline={p.user.isOnline}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-slate-900 dark:text-white">
                            {getParticipantDisplayName(p)}
                            {p.userId === currentUserId ? ' (You)' : ''}
                          </p>
                          {p.role === 'ADMIN' && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-blue-600 dark:text-blue-400">
                              <ShieldCheck className="h-3 w-3" />
                              Admin
                            </span>
                          )}
                        </div>
                      </div>
                      {isAdmin && p.userId !== currentUserId && (
                        <button
                          type="button"
                          onClick={() => void handleRemoveMember(p.userId)}
                          className="rounded-full p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                          title="Remove member"
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}

                  {isAdmin && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => setAddingMember((v) => !v)}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/10"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Add people
                      </button>
                      {addingMember && (
                        <div className="mt-1 space-y-1 rounded-xl border border-slate-200 p-2 dark:border-[#3e4042]">
                          <input
                            type="text"
                            value={memberSearch}
                            onChange={(e) => setMemberSearch(e.target.value)}
                            placeholder="Search users..."
                            className="w-full rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs text-slate-900 outline-none dark:bg-[#3a3b3c] dark:text-white"
                          />
                          <div className="max-h-32 overflow-y-auto">
                            {memberResults.map((u) => (
                              <button
                                key={u.id}
                                type="button"
                                onClick={() => void handleAddMember(u.id)}
                                className="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-xs hover:bg-slate-100 dark:hover:bg-[#3a3b3c]"
                              >
                                <Avatar name={u.displayName} src={u.avatarUrl} size="sm" />
                                <span className="truncate text-slate-800 dark:text-slate-100">
                                  {u.displayName}
                                </span>
                              </button>
                            ))}
                            {memberResults.length === 0 && (
                              <p className="py-1 text-center text-[11px] text-slate-400">
                                No users to add.
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleRemoveMember(currentUserId)}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Leave group
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Shared Media & Files */}
          <div>
            <button
              type="button"
              onClick={() => setOpenMedia((v) => !v)}
              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-[#3a3b3c]"
            >
              <span>Media & files</span>
              {openMedia ? (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronRight className="h-4 w-4 text-slate-400" />
              )}
            </button>
            {openMedia && (
              <div className="space-y-3 px-2 py-1">
                {imageAttachments.length === 0 && fileAttachments.length === 0 ? (
                  <p className="py-2 text-center text-xs text-slate-400">No shared media yet.</p>
                ) : (
                  <>
                    {imageAttachments.length > 0 && (
                      <div>
                        <p className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-slate-400">
                          <ImageIcon className="h-3 w-3" /> Images ({imageAttachments.length})
                        </p>
                        <div className="grid grid-cols-3 gap-1">
                          {imageAttachments.map((img) => (
                            <button
                              key={img.id}
                              type="button"
                              onClick={() => setLightboxUrl(img.url)}
                              className="aspect-square overflow-hidden rounded-lg bg-slate-100 dark:bg-[#3a3b3c]"
                            >
                              <img
                                src={img.url}
                                alt={img.fileName}
                                className="h-full w-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {fileAttachments.length > 0 && (
                      <div className="space-y-1">
                        <p className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                          <FileText className="h-3 w-3" /> Files ({fileAttachments.length})
                        </p>
                        {fileAttachments.map((f) => (
                          <a
                            key={f.id}
                            href={f.url}
                            download={f.fileName}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs hover:bg-slate-100 dark:bg-[#3a3b3c] dark:hover:bg-[#4e4f50]"
                          >
                            <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                              {f.fileName}
                            </span>
                            <span className="ml-2 shrink-0 text-[10px] text-slate-400">
                              {formatFileSize(f.sizeBytes)}
                            </span>
                          </a>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Privacy & Support (1-on-1 only) */}
          {conversation.type === 'DIRECT' && other && (
            <div>
              <button
                type="button"
                onClick={() => setOpenPrivacy((v) => !v)}
                className="flex w-full items-center justify-between rounded-xl px-2.5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-[#3a3b3c]"
              >
                <span>Privacy & support</span>
                {openPrivacy ? (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                )}
              </button>
              {openPrivacy && (
                <div className="px-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleBlock()}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-sm text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    <Ban className="h-4 w-4" />
                    {conversation.isBlockedByMe ? 'Unblock user' : 'Block user'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

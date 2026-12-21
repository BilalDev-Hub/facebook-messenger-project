import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, ShieldBan, X } from 'lucide-react';
import type { PublicUserDTO } from '@messenger/shared';
import { userApi } from '../../api/endpoints';
import { useAuthStore } from '../../store/authStore';
import { useChatStore } from '../../store/chatStore';
import { useUiStore } from '../../store/uiStore';
import { Avatar } from '../common/Avatar';

interface ProfileModalProps {
  onClose: () => void;
}

export function ProfileModal({ onClose }: ProfileModalProps) {
  const { user, updateProfile, logout } = useAuthStore();
  const resetChat = useChatStore((s) => s.reset);
  const showToast = useUiStore((s) => s.showToast);

  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [showActiveStatus, setShowActiveStatus] = useState(user?.showActiveStatus ?? true);
  const [blockedUsers, setBlockedUsers] = useState<PublicUserDTO[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    void userApi
      .listBlocked()
      .then((res) => setBlockedUsers(res.users))
      .catch(() => setBlockedUsers([]));
  }, []);

  if (!user) return null;

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateProfile({
        displayName: displayName.trim(),
        bio: bio.trim() || null,
        showActiveStatus,
      });
      showToast('Profile updated.');
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUnblock = async (id: string) => {
    try {
      await userApi.unblock(id);
      setBlockedUsers((prev) => prev.filter((u) => u.id !== id));
      showToast('User unblocked.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to unblock user.');
    }
  };

  const handleLogout = async () => {
    await logout();
    resetChat();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-[#242526]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Profile & Settings</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-[#3a3b3c] dark:text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 flex items-center gap-3">
          <Avatar name={user.displayName} src={user.avatarUrl} size="lg" isOnline={showActiveStatus} />
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">{user.displayName}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              @{user.username} · {user.email}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Display Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-[#3e4042] dark:bg-[#3a3b3c] dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Bio
            </label>
            <textarea
              rows={2}
              maxLength={200}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell people a little about yourself..."
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-[#3e4042] dark:bg-[#3a3b3c] dark:text-white"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-[#3a3b3c]">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">Active Status</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Show friends when you’re online
              </p>
            </div>
            <input
              type="checkbox"
              checked={showActiveStatus}
              onChange={(e) => setShowActiveStatus(e.target.checked)}
              className="h-4 w-4 accent-blue-600"
            />
          </label>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full rounded-xl bg-[#0084FF] py-2 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:opacity-60"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        {blockedUsers.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-3 dark:border-[#3e4042]">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <ShieldBan className="h-3.5 w-3.5" /> Blocked Users ({blockedUsers.length})
            </p>
            <div className="max-h-28 space-y-1 overflow-y-auto">
              {blockedUsers.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-[#3a3b3c]"
                >
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-100">
                    {b.displayName}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleUnblock(b.id)}
                    className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    Unblock
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => void handleLogout()}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-400 dark:hover:bg-rose-950/40"
        >
          <LogOut className="h-4 w-4" />
          Log Out
        </button>
      </div>
    </div>
  );
}

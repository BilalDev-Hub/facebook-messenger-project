import { WifiOff } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useChatStore } from '../../store/chatStore';
import { useUiStore } from '../../store/uiStore';
import { ChatHeader } from '../chat/ChatHeader';
import { MessageComposer } from '../chat/MessageComposer';
import { MessageList } from '../chat/MessageList';
import { SearchInChatPanel } from '../chat/SearchInChatPanel';
import { MessengerLogo } from '../common/MessengerLogo';
import { ChatInfoDrawer } from '../info/ChatInfoDrawer';
import { ForwardMessageModal } from '../modals/ForwardMessageModal';
import { ImageLightbox } from '../modals/ImageLightbox';
import { NewChatModal } from '../modals/NewChatModal';
import { NicknamesModal } from '../modals/NicknamesModal';
import { ProfileModal } from '../modals/ProfileModal';
import { ShareConnectModal } from '../modals/ShareConnectModal';
import { ThemePickerModal } from '../modals/ThemePickerModal';
import { ChatSidebar } from '../sidebar/ChatSidebar';
import { NavigationRail } from './NavigationRail';

export function MessengerLayout() {
  const user = useAuthStore((s) => s.user);
  const {
    conversations,
    archivedConversations,
    activeConversationId,
    messagesByConv,
    typingByConv,
    connectionStatus,
  } = useChatStore();
  const {
    showInfoDrawer,
    setShowInfoDrawer,
    showSearchInChat,
    mobileView,
    activeModal,
    setActiveModal,
    forwardingMessage,
    setForwardingMessage,
    toastMessage,
    clearToast,
  } = useUiStore();

  if (!user) return null;

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ??
    archivedConversations.find((c) => c.id === activeConversationId) ??
    null;

  const bucket = activeConversation ? messagesByConv[activeConversation.id] : undefined;
  const showBanner = connectionStatus === 'reconnecting' || connectionStatus === 'offline';

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#f6f7f9] dark:bg-[#141518]">
      {/* Slim Connection Status Banner */}
      {showBanner && (
        <div
          role="status"
          className={`flex shrink-0 items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium text-white ${
            connectionStatus === 'offline' ? 'bg-rose-600' : 'bg-amber-600'
          }`}
        >
          <WifiOff className="h-3.5 w-3.5" />
          <span>
            {connectionStatus === 'offline'
              ? 'You are offline. Messages will resume when back online.'
              : 'Connection interrupted. Reconnecting...'}
          </span>
        </div>
      )}

      {/* Main Responsive Shell */}
      <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
        {/* Desktop Navigation Rail + Mobile Sidebar View */}
        <div
          className={`min-h-0 min-w-0 flex-col md:flex-row ${
            mobileView === 'chat' ? 'hidden md:flex' : 'flex w-full md:w-auto'
          }`}
        >
          <div className="hidden h-full md:flex">
            <NavigationRail />
          </div>
          <div className="min-h-0 min-w-0 flex-1 md:flex-none">
            <ChatSidebar />
          </div>
          {/* Mobile Bottom Tab Bar (only on sidebar view) */}
          <NavigationRail />
        </div>

        {/* Center Chat Pane */}
        <main
          className={`min-h-0 min-w-0 flex-1 flex-col bg-[#f6f7f9] dark:bg-[#141518] ${
            mobileView === 'sidebar' ? 'hidden md:flex' : 'flex'
          }`}
        >
          {activeConversation ? (
            <>
              <ChatHeader conversation={activeConversation} currentUserId={user.id} />
              {showSearchInChat && <SearchInChatPanel conversationId={activeConversation.id} />}
              <MessageList
                conversation={activeConversation}
                currentUserId={user.id}
                messages={bucket?.items ?? []}
                hasMore={bucket?.hasMore ?? false}
                isLoading={bucket?.isLoading ?? false}
                typingUserIds={typingByConv[activeConversation.id] ?? []}
              />
              <MessageComposer conversation={activeConversation} />
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center">
              <MessengerLogo size={56} />
              <h2 className="mt-4 text-xl font-bold text-[#111318] dark:text-white">
                Select a chat to start messaging
              </h2>
              <p className="mt-1 max-w-sm text-sm text-[#525866] dark:text-[#a1a7b3]">
                Choose a conversation from the list or share your invite link to connect with anyone.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal('new-chat')}
                  className="rounded-xl bg-[#0084FF] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#0073e6]"
                >
                  New message
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('share')}
                  className="rounded-xl border border-black/10 bg-white px-5 py-2 text-sm font-semibold text-[#111318] transition hover:bg-[#f2f4f7] dark:border-white/10 dark:bg-[#1b1c1f] dark:text-white dark:hover:bg-[#25272c]"
                >
                  Share invite link
                </button>
              </div>
            </div>
          )}
        </main>

        {/* Right Info Drawer — docked on lg+, slide-over overlay on mobile/tablet */}
        {activeConversation && showInfoDrawer && (
          <>
            <div className="hidden h-full lg:flex">
              <ChatInfoDrawer conversation={activeConversation} currentUserId={user.id} />
            </div>
            <div className="fixed inset-0 z-40 flex justify-end lg:hidden">
              <div
                className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
                onClick={() => setShowInfoDrawer(false)}
                aria-hidden="true"
              />
              <div className="relative z-10 flex h-full max-w-[90vw]">
                <ChatInfoDrawer conversation={activeConversation} currentUserId={user.id} />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modals */}
      {activeModal === 'new-chat' && (
        <NewChatModal mode="direct" onClose={() => setActiveModal(null)} />
      )}
      {activeModal === 'new-group' && (
        <NewChatModal mode="group" onClose={() => setActiveModal(null)} />
      )}
      {activeModal === 'profile' && <ProfileModal onClose={() => setActiveModal(null)} />}
      {activeModal === 'share' && <ShareConnectModal onClose={() => setActiveModal(null)} />}
      {activeModal === 'theme' && activeConversation && (
        <ThemePickerModal conversation={activeConversation} onClose={() => setActiveModal(null)} />
      )}
      {activeModal === 'nicknames' && activeConversation && (
        <NicknamesModal conversation={activeConversation} onClose={() => setActiveModal(null)} />
      )}
      {forwardingMessage && (
        <ForwardMessageModal
          message={forwardingMessage}
          onClose={() => setForwardingMessage(null)}
        />
      )}

      <ImageLightbox />

      {/* Toast notification */}
      {toastMessage && (
        <button
          type="button"
          onClick={clearToast}
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#111318] px-5 py-2.5 text-sm font-medium text-white shadow-xl md:bottom-5 dark:bg-white dark:text-[#111318]"
        >
          {toastMessage}
        </button>
      )}
    </div>
  );
}

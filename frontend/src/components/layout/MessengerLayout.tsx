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
import { ThemePickerModal } from '../modals/ThemePickerModal';
import { ChatSidebar } from '../sidebar/ChatSidebar';

export function MessengerLayout() {
  const user = useAuthStore((s) => s.user);
  const {
    conversations,
    archivedConversations,
    activeConversationId,
    messagesByConv,
    typingByConv,
  } = useChatStore();
  const {
    showInfoDrawer,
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

  return (
    <div className="flex h-full w-full overflow-hidden bg-[#f6f7f9] dark:bg-[#141518]">
      {/* Left Sidebar */}
      <div className={`${mobileView === 'chat' ? 'hidden md:flex' : 'flex w-full md:w-auto'}`}>
        <ChatSidebar />
      </div>

      {/* Center Chat Pane */}
      <main
        className={`min-w-0 flex-1 flex-col bg-[#f6f7f9] dark:bg-[#141518] ${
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
            <MessengerLogo size={64} />
            <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
              Select a chat to start messaging
            </h2>
            <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              Choose a conversation from the sidebar or start a new direct or group chat.
            </p>
            <button
              type="button"
              onClick={() => setActiveModal('new-chat')}
              className="mt-5 rounded-full bg-[#0084FF] px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-600"
            >
              Start a New Chat
            </button>
          </div>
        )}
      </main>

      {/* Right Info Drawer */}
      {activeConversation && showInfoDrawer && (
        <div className="hidden lg:flex">
          <ChatInfoDrawer conversation={activeConversation} currentUserId={user.id} />
        </div>
      )}

      {/* Modals */}
      {activeModal === 'new-chat' && (
        <NewChatModal mode="direct" onClose={() => setActiveModal(null)} />
      )}
      {activeModal === 'new-group' && (
        <NewChatModal mode="group" onClose={() => setActiveModal(null)} />
      )}
      {activeModal === 'profile' && <ProfileModal onClose={() => setActiveModal(null)} />}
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
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-xl dark:bg-white dark:text-slate-900"
        >
          {toastMessage}
        </button>
      )}
    </div>
  );
}

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ConversationDTO, MessageDTO } from '@messenger/shared';
import { messageApi } from '../api/endpoints';
import { ForwardMessageModal } from '../components/modals/ForwardMessageModal';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';

const NOW = new Date().toISOString();

const mockUser = {
  id: 'u1',
  email: 'ali@messenger.demo',
  username: 'ali',
  displayName: 'Ali Khan',
  avatarUrl: null,
  bio: null,
  showActiveStatus: true,
  isOnline: true,
  lastSeenAt: NOW,
  createdAt: NOW,
  updatedAt: NOW,
};

const conversations: ConversationDTO[] = [
  {
    id: 'c-group',
    type: 'GROUP',
    name: 'SCD Project Team',
    avatarUrl: null,
    themeId: 'classic',
    quickEmoji: '👍',
    createdById: 'u1',
    lastMessageAt: NOW,
    createdAt: NOW,
    updatedAt: NOW,
    participants: [],
    lastMessage: null,
    unreadCount: 0,
    isBlockedByMe: false,
    isBlockingMe: false,
  },
  {
    id: 'c-sara',
    type: 'DIRECT',
    name: null,
    avatarUrl: null,
    themeId: 'berry',
    quickEmoji: '❤️',
    createdById: 'u1',
    lastMessageAt: NOW,
    createdAt: NOW,
    updatedAt: NOW,
    participants: [
      {
        id: 'ps',
        conversationId: 'c-sara',
        userId: 'u2',
        role: 'MEMBER',
        nickname: null,
        isMuted: false,
        isArchived: false,
        isPinned: false,
        joinedAt: NOW,
        lastReadAt: null,
        user: {
          id: 'u2',
          username: 'sara',
          displayName: 'Sara Ahmed',
          avatarUrl: null,
          bio: null,
          isOnline: true,
          lastSeenAt: NOW,
        },
      },
    ],
    lastMessage: null,
    unreadCount: 0,
    isBlockedByMe: false,
    isBlockingMe: false,
  },
];

const sampleMessage: MessageDTO = {
  id: 'msg-99',
  conversationId: 'c-sara',
  senderId: 'u2',
  sender: mockUser,
  type: 'TEXT',
  content: 'Demo is at 10 AM',
  replyToId: null,
  replyTo: null,
  isEdited: false,
  editedAt: null,
  isForwarded: false,
  deletedForAll: false,
  attachments: [],
  reactions: [],
  receipts: [],
  createdAt: NOW,
  updatedAt: NOW,
};

describe('ForwardMessageModal', () => {
  const onClose = vi.fn();

  beforeEach(() => {
    onClose.mockClear();
    useAuthStore.setState({ user: mockUser });
    useChatStore.setState({ conversations, archivedConversations: [] });
  });

  it('filters conversations, selects a chat, and calls messageApi.forward', async () => {
    const forwardSpy = vi
      .spyOn(messageApi, 'forward')
      .mockResolvedValue({ messages: [sampleMessage] });
    const user = userEvent.setup();

    render(<ForwardMessageModal message={sampleMessage} onClose={onClose} />);

    expect(screen.getByText('Demo is at 10 AM')).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText('Search chats...'), 'SCD');
    expect(screen.queryByText('Sara Ahmed')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /SCD Project Team/i }));
    await user.click(screen.getByRole('button', { name: /Forward \(1\)/i }));

    expect(forwardSpy).toHaveBeenCalledWith('msg-99', ['c-group']);
    expect(onClose).toHaveBeenCalled();
    forwardSpy.mockRestore();
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CHAT_THEMES, type MessageDTO, type ParticipantDTO } from '@messenger/shared';
import { MessageBubble } from '../components/chat/MessageBubble';
import { useChatStore } from '../store/chatStore';

const NOW = new Date().toISOString();

const participants: ParticipantDTO[] = [
  {
    id: 'p1',
    conversationId: 'c1',
    userId: 'u1',
    role: 'MEMBER',
    nickname: null,
    isMuted: false,
    isArchived: false,
    isPinned: false,
    joinedAt: NOW,
    lastReadAt: null,
    user: {
      id: 'u1',
      username: 'ali',
      displayName: 'Ali Khan',
      avatarUrl: null,
      bio: null,
      isOnline: true,
      lastSeenAt: NOW,
    },
  },
];

function makeMessage(overrides: Partial<MessageDTO> = {}): MessageDTO {
  return {
    id: 'm1',
    conversationId: 'c1',
    senderId: 'u1',
    sender: participants[0].user,
    type: 'TEXT',
    content: 'Hello world',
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
    ...overrides,
  };
}

describe('MessageBubble', () => {
  const reactSpy = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    reactSpy.mockClear();
    useChatStore.setState({ reactToMessage: reactSpy });
  });

  it('renders forwarded, edited, reply snippet, and triggers reaction click', async () => {
    const user = userEvent.setup();
    render(
      <MessageBubble
        message={makeMessage({
          isForwarded: true,
          isEdited: true,
          replyTo: {
            id: 'm0',
            senderId: 'u2',
            senderName: 'Sara',
            type: 'TEXT',
            content: 'Original question',
            deletedForAll: false,
          },
          reactions: [{ id: 'r1', messageId: 'm1', userId: 'u2', emoji: '❤️', createdAt: NOW }],
        })}
        currentUserId="u1"
        isGroup={false}
        isFirstInGroup
        isLastInGroup
        theme={CHAT_THEMES.classic}
        seenByParticipants={[]}
        isLastOwnMessage
        participants={participants}
      />,
    );

    expect(screen.getByText('Forwarded')).toBeInTheDocument();
    expect(screen.getByText('(edited)')).toBeInTheDocument();
    expect(screen.getByText(/Original question/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '❤️' }));
    expect(reactSpy).toHaveBeenCalledWith('m1', '❤️');
  });

  it('renders unsent tombstone when deletedForAll is true', () => {
    render(
      <MessageBubble
        message={makeMessage({ deletedForAll: true, content: null })}
        currentUserId="u1"
        isGroup={false}
        isFirstInGroup
        isLastInGroup
        theme={CHAT_THEMES.classic}
        seenByParticipants={[]}
        isLastOwnMessage={false}
        participants={participants}
      />,
    );

    expect(screen.getByText('You unsent a message')).toBeInTheDocument();
  });

  it('renders VoiceMessagePlayer for audio attachments', () => {
    render(
      <MessageBubble
        message={makeMessage({
          type: 'AUDIO',
          content: null,
          attachments: [
            {
              id: 'a1',
              messageId: 'm1',
              url: '/uploads/note.webm',
              fileName: 'note.webm',
              mimeType: 'audio/webm',
              sizeBytes: 4096,
              createdAt: NOW,
            },
          ],
        })}
        currentUserId="u1"
        isGroup={false}
        isFirstInGroup
        isLastInGroup
        theme={CHAT_THEMES.classic}
        seenByParticipants={[]}
        isLastOwnMessage
        participants={participants}
      />,
    );

    expect(screen.getByRole('button', { name: 'Play voice message' })).toBeInTheDocument();
  });
});

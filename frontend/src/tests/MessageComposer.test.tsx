import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ConversationDTO } from '@messenger/shared';
import { uploadApi } from '../api/endpoints';
import { MessageComposer } from '../components/chat/MessageComposer';
import { useChatStore } from '../store/chatStore';

const NOW = new Date().toISOString();

const conversation: ConversationDTO = {
  id: 'c1',
  type: 'DIRECT',
  name: null,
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
};

describe('MessageComposer mobile voice fallback', () => {
  const sendMessageSpy = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    sendMessageSpy.mockClear();
    useChatStore.setState({
      replyToMessage: null,
      editingMessage: null,
      sendMessage: sendMessageSpy,
      emitTyping: vi.fn(),
    });
  });

  it('triggers fallback audio input when MediaRecorder/getUserMedia is unavailable and sends AUDIO message', async () => {
    const uploadSpy = vi.spyOn(uploadApi, 'uploadFile').mockResolvedValue({
      file: {
        url: '/uploads/mobile-note.m4a',
        fileName: 'mobile-note.m4a',
        mimeType: 'audio/mp4',
        sizeBytes: 1024,
      },
    });

    const originalMediaDevices = navigator.mediaDevices;
    Object.defineProperty(navigator, 'mediaDevices', {
      value: undefined,
      configurable: true,
    });

    try {
      const user = userEvent.setup();
      render(<MessageComposer conversation={conversation} />);

      const fallbackInput = screen.getByLabelText('Upload voice recording') as HTMLInputElement;
      const clickSpy = vi.spyOn(fallbackInput, 'click');

      await user.click(screen.getByTitle('Record a voice message'));
      expect(clickSpy).toHaveBeenCalledTimes(1);

      const audioFile = new File(['audio-bytes'], 'mobile-note.m4a', { type: 'audio/mp4' });
      fireEvent.change(fallbackInput, { target: { files: [audioFile] } });

      await waitFor(() => {
        expect(uploadSpy).toHaveBeenCalledWith(audioFile);
        expect(sendMessageSpy).toHaveBeenCalledWith({
          conversationId: 'c1',
          type: 'AUDIO',
          attachments: [
            {
              url: '/uploads/mobile-note.m4a',
              fileName: 'mobile-note.m4a',
              mimeType: 'audio/mp4',
              sizeBytes: 1024,
            },
          ],
        });
      });
    } finally {
      Object.defineProperty(navigator, 'mediaDevices', {
        value: originalMediaDevices,
        configurable: true,
      });
      uploadSpy.mockRestore();
    }
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ConversationDTO, PublicUserDTO } from '@messenger/shared';
import { userApi } from '../api/endpoints';
import { ShareConnectModal } from '../components/modals/ShareConnectModal';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';

const NOW = new Date().toISOString();

const mockUser = {
  id: 'u1',
  email: 'ali@messenger.demo',
  username: 'ali_khan',
  displayName: 'Ali Khan',
  avatarUrl: null,
  bio: null,
  showActiveStatus: true,
  isOnline: true,
  lastSeenAt: NOW,
  createdAt: NOW,
  updatedAt: NOW,
};

const targetUser: PublicUserDTO = {
  id: 'u2',
  username: 'sara_ahmed',
  displayName: 'Sara Ahmed',
  avatarUrl: null,
  bio: null,
  isOnline: true,
  lastSeenAt: NOW,
};

describe('ShareConnectModal', () => {
  const onClose = vi.fn();
  const startDirectChatSpy = vi.fn().mockResolvedValue({} as ConversationDTO);

  beforeEach(() => {
    onClose.mockClear();
    startDirectChatSpy.mockClear();
    useAuthStore.setState({ user: mockUser });
    useChatStore.setState({
      connectionStatus: 'connected',
      startDirectChat: startDirectChatSpy,
    });
  });

  it('displays the invite link with username and connects via @username', async () => {
    const findSpy = vi
      .spyOn(userApi, 'findByUsername')
      .mockResolvedValue({ user: targetUser });
    const user = userEvent.setup();

    render(<ShareConnectModal onClose={onClose} />);

    const linkInput = screen.getByDisplayValue(/\?chat=ali_khan/) as HTMLInputElement;
    expect(linkInput).toBeInTheDocument();
    expect(screen.getByText('Connected')).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText('sara_ahmed'), '@sara_ahmed');
    await user.click(screen.getByRole('button', { name: 'Chat' }));

    expect(findSpy).toHaveBeenCalledWith('sara_ahmed');
    expect(startDirectChatSpy).toHaveBeenCalledWith('u2');
    expect(onClose).toHaveBeenCalled();

    findSpy.mockRestore();
  });
});

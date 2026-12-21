import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthView } from '../components/auth/AuthView';
import { useAuthStore } from '../store/authStore';

describe('AuthView', () => {
  const loginSpy = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    loginSpy.mockClear();
    useAuthStore.setState({
      user: null,
      accessToken: null,
      isLoading: false,
      error: null,
      login: loginSpy,
    });
  });

  it('switches between Sign in and Create account modes', async () => {
    const user = userEvent.setup();
    render(<AuthView />);

    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByPlaceholderText('Ayesha Tariq')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByPlaceholderText('ali@messenger.demo')).toBeInTheDocument();
  });

  it('fills demo account credentials and submits login', async () => {
    const user = userEvent.setup();
    render(<AuthView />);

    await user.click(screen.getByRole('button', { name: /Ali Khan/i }));

    const identifierInput = screen.getByPlaceholderText('ali@messenger.demo') as HTMLInputElement;
    expect(identifierInput.value).toBe('ali@messenger.demo');

    const submitButtons = screen.getAllByRole('button', { name: /Sign in/i });
    const submitButton = submitButtons[submitButtons.length - 1];
    await user.click(submitButton);

    expect(loginSpy).toHaveBeenCalledWith('ali@messenger.demo', 'Password123!');
  });
});

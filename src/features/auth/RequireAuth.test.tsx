import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthContextProps } from 'react-oidc-context';
import { RequireAuth } from './RequireAuth';

const mockUseAuth = vi.fn();

vi.mock('react-oidc-context', () => ({
  useAuth: () => mockUseAuth() as AuthContextProps,
}));

function authState(overrides: Partial<AuthContextProps>): Partial<AuthContextProps> {
  return {
    isLoading: false,
    isAuthenticated: false,
    error: undefined,
    signinRedirect: vi.fn(),
    ...overrides,
  };
}

describe('RequireAuth', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  it('shows a session splash while the OIDC library is resolving', () => {
    mockUseAuth.mockReturnValue(authState({ isLoading: true }));
    render(<RequireAuth>secret content</RequireAuth>);

    expect(screen.getByRole('status')).toHaveTextContent('Checking your session…');
    expect(screen.queryByText('secret content')).not.toBeInTheDocument();
  });

  it('shows the sign-in screen when unauthenticated and triggers the redirect', async () => {
    const user = userEvent.setup();
    const signinRedirect = vi.fn().mockResolvedValue(undefined);
    mockUseAuth.mockReturnValue(authState({ signinRedirect }));
    render(<RequireAuth>secret content</RequireAuth>);

    expect(
      screen.getByRole('heading', { name: 'Customer Service Request Portal' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('secret content')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sign in with SSO' }));
    expect(signinRedirect).toHaveBeenCalledTimes(1);
  });

  it('shows the sign-in error returned by the provider', () => {
    mockUseAuth.mockReturnValue(
      authState({ error: new Error('invalid_grant') as AuthContextProps['error'] }),
    );
    render(<RequireAuth>secret content</RequireAuth>);

    expect(screen.getByRole('alert')).toHaveTextContent('invalid_grant');
  });

  it('renders children for an authenticated session', () => {
    mockUseAuth.mockReturnValue(authState({ isAuthenticated: true }));
    render(<RequireAuth>secret content</RequireAuth>);

    expect(screen.getByText('secret content')).toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthContextProps } from 'react-oidc-context';
import { AppShell } from './AppShell';

const mockUseAuth = vi.fn();

vi.mock('react-oidc-context', () => ({
  useAuth: () => mockUseAuth() as AuthContextProps,
}));

function renderShell() {
  return render(
    <MemoryRouter initialEntries={['/requests']}>
      <Routes>
        <Route path="/requests" element={<AppShell />}>
          <Route index element={<p>page content</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('AppShell', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  it("shows the signed-in user's initials and opens the menu with their email", async () => {
    const signoutRedirect = vi.fn();
    mockUseAuth.mockReturnValue({
      user: {
        profile: { name: 'Alice Johnson', email: 'alice.johnson@example.com' },
      },
      signoutRedirect,
    });
    const user = userEvent.setup();
    renderShell();

    expect(screen.getByText('AJ')).toBeInTheDocument();

    const menuButton = screen.getByRole('button', { name: /Alice Johnson/ });
    await user.click(menuButton);

    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.getByText('alice.johnson@example.com')).toBeInTheDocument();

    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));
    expect(signoutRedirect).toHaveBeenCalledTimes(1);
  });

  it('renders the routed page content inside the shell', () => {
    mockUseAuth.mockReturnValue({ user: undefined, signoutRedirect: vi.fn() });
    renderShell();
    expect(screen.getByText('page content')).toBeInTheDocument();
  });
});

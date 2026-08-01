import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { RequestsListPage } from '../features/requests/pages/RequestsListPage';
import { RequestDetailPage } from '../features/requests/pages/RequestDetailPage';
import { CreateRequestPage } from '../features/requests/pages/CreateRequestPage';
import { SignInPage } from '../features/auth/SignInPage';

vi.mock('react-oidc-context', () => ({
  useAuth: () => ({ error: undefined, signinRedirect: vi.fn() }),
}));

/**
 * Automated accessibility checks (axe-core) for every top-level page.
 * These catch structural issues (missing labels, contrast, invalid ARIA)
 * that manual review can miss; they complement, not replace, the
 * behavioural tests in each page's own test file.
 */

function renderRoute(initialEntry: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/requests" element={<RequestsListPage />} />
          <Route path="/requests/new" element={<CreateRequestPage />} />
          <Route path="/requests/:requestId" element={<RequestDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('accessibility', () => {
  it('the requests list has no axe violations once loaded', async () => {
    const { container } = renderRoute('/requests');
    await screen.findByRole('table');

    expect(await axe(container)).toHaveNoViolations();
  });

  it('the request detail page has no axe violations once loaded', async () => {
    const { container } = renderRoute('/requests/REQ-1001');
    await screen.findByRole('heading', { level: 1 });

    expect(await axe(container)).toHaveNoViolations();
  });

  it('the create-request form has no axe violations', async () => {
    const { container } = renderRoute('/requests/new');
    await screen.findByRole('heading', { name: 'Create new request' });

    expect(await axe(container)).toHaveNoViolations();
  });

  it('the sign-in screen has no axe violations', async () => {
    const { container } = render(<SignInPage />);
    await waitFor(() => screen.getByRole('button', { name: 'Sign in with SSO' }));

    expect(await axe(container)).toHaveNoViolations();
  });
});

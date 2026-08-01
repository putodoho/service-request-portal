import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HttpResponse, http } from 'msw';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { server } from '../../../mocks/server';
import { RequestDetailPage } from './RequestDetailPage';

// Seed reference: REQ-1001 is OPEN, REQ-1004 is CLOSED (see src/mocks/seed.ts).
const OPEN_ID = 'REQ-1001';
const CLOSED_ID = 'REQ-1004';

function renderDetailPage(id: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/requests/${id}`]}>
        <Routes>
          <Route path="/requests/:requestId" element={<RequestDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('RequestDetailPage', () => {
  it('renders the request details including the version', async () => {
    renderDetailPage(OPEN_ID);

    expect(
      await screen.findByRole('heading', {
        name: 'Unable to access customer portal',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(OPEN_ID)).toBeInTheDocument();
    expect(screen.getByText('Open')).toBeInTheDocument();
    expect(screen.getByText('v1')).toBeInTheDocument();
    expect(screen.getByText(/alice\.johnson@example\.com/)).toBeInTheDocument();
  });

  it('shows a not-found state for an unknown id', async () => {
    renderDetailPage('REQ-9999');

    expect(await screen.findByText('Service request not found')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Back to requests' }),
    ).toBeInTheDocument();
  });

  it('offers only the transitions allowed for the current status', async () => {
    renderDetailPage(OPEN_ID);
    await screen.findByRole('heading', { name: /Unable to access/ });

    expect(
      screen.getByRole('button', { name: 'Start progress' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Close request' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Resolve' }),
    ).not.toBeInTheDocument();
  });

  it('shows a terminal note instead of actions for a CLOSED request', async () => {
    renderDetailPage(CLOSED_ID);
    await screen.findByText(CLOSED_ID);

    expect(
      screen.getByText('This request is closed. No further changes are allowed.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Start progress' }),
    ).not.toBeInTheDocument();
  });

  it('applies a transition through the confirmation modal', async () => {
    const user = userEvent.setup();
    renderDetailPage(OPEN_ID);
    await screen.findByRole('heading', { name: /Unable to access/ });

    await user.click(screen.getByRole('button', { name: 'Start progress' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('In Progress')).toBeInTheDocument();

    await user.type(
      within(dialog).getByLabelText(/add a note/i),
      'Taking a look now.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('v2')).toBeInTheDocument();
  });

  it('shows the conflict banner on 409 and recovers via Refresh', async () => {
    const user = userEvent.setup();
    renderDetailPage(OPEN_ID);
    await screen.findByRole('heading', { name: /Unable to access/ });

    // Override the PATCH handler for this test only: simulate a concurrent edit.
    server.use(
      http.patch('/api/requests/:requestId/status', () =>
        HttpResponse.json(
          {
            type: 'https://api.example.test/problems/version-conflict',
            title: 'Update conflict',
            status: 409,
            detail:
              'The request was updated by someone else. Refresh and try again.',
            traceId: 'test-conflict',
          },
          { status: 409, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );

    await user.click(screen.getByRole('button', { name: 'Start progress' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Confirm',
      }),
    );

    expect(
      await screen.findByText('This request was updated by someone else.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Refresh restores the normal handlers' data and clears the banner.
    server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Refresh' }));

    await waitFor(() => {
      expect(
        screen.queryByText('This request was updated by someone else.'),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText('Open')).toBeInTheDocument();
  });

  it('keeps the modal open and shows the message on a 422 transition error', async () => {
    const user = userEvent.setup();
    renderDetailPage(OPEN_ID);
    await screen.findByRole('heading', { name: /Unable to access/ });

    server.use(
      http.patch('/api/requests/:requestId/status', () =>
        HttpResponse.json(
          {
            type: 'https://api.example.test/problems/validation-error',
            title: 'Invalid status transition',
            status: 422,
            detail: 'Transition from OPEN to RESOLVED is not allowed.',
            errors: { status: ['Transition from OPEN to RESOLVED is not allowed.'] },
          },
          { status: 422, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );

    await user.click(screen.getByRole('button', { name: 'Start progress' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));

    expect(
      await within(dialog).findByText(
        'Transition from OPEN to RESOLVED is not allowed.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

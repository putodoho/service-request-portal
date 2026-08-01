import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { RequestsListPage } from './RequestsListPage';

function renderListPage(initialEntry = '/requests') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/requests" element={<RequestsListPage />} />
          <Route path="/requests/new" element={<p>new request page</p>} />
          <Route path="/requests/:requestId" element={<p>detail page</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('RequestsListPage', () => {
  it('renders the first page of requests from the API', async () => {
    renderListPage();

    // 10 rows on page 1 of the seed, newest first (REQ-1045).
    const table = await screen.findByRole('table');
    expect(await within(table).findByText('REQ-1045')).toBeInTheDocument();
    expect(within(table).getAllByRole('row')).toHaveLength(11); // header + 10
    expect(screen.getByText('Showing 1–10 of 45')).toBeInTheDocument();
  });

  it('searches by requester name after the debounce', async () => {
    const user = userEvent.setup();
    renderListPage();
    await screen.findByRole('table');

    await user.type(screen.getByRole('searchbox'), 'alice');

    await waitFor(() => {
      expect(screen.getByText(/Showing 1–5 of 5/)).toBeInTheDocument();
    });
    const table = screen.getByRole('table');
    expect(within(table).getAllByText('Alice Johnson').length).toBeGreaterThan(0);
    expect(within(table).queryByText('Bob Smith')).not.toBeInTheDocument();
  });

  it('filters by status and priority combined', async () => {
    const user = userEvent.setup();
    renderListPage();
    await screen.findByRole('table');

    await user.selectOptions(screen.getByLabelText('Status'), 'OPEN');
    await user.selectOptions(screen.getByLabelText('Priority'), 'HIGH');

    await waitFor(() => {
      expect(screen.getByText(/Showing 1–3 of 3/)).toBeInTheDocument();
    });
    const table = screen.getByRole('table');
    expect(within(table).getAllByText('Open')).toHaveLength(3);
    expect(within(table).getAllByText('High')).toHaveLength(3);
  });

  it('navigates between pages and keeps the result count', async () => {
    const user = userEvent.setup();
    renderListPage();
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: '2' }));

    await waitFor(() => {
      expect(screen.getByText('Showing 11–20 of 45')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: '2' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('shows the empty state with a clear-filters action when nothing matches', async () => {
    const user = userEvent.setup();
    renderListPage();
    await screen.findByRole('table');

    await user.type(screen.getByRole('searchbox'), 'zzz-no-match');

    expect(
      await screen.findByText('No requests match your filters'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByRole('table')).toBeInTheDocument();
  });

  it('reads its initial state from the URL query string', async () => {
    renderListPage('/requests?status=CLOSED&page=1');

    await waitFor(() => {
      expect(screen.getByText(/of 11/)).toBeInTheDocument();
    });
    const table = screen.getByRole('table');
    expect(within(table).getAllByText('Closed').length).toBeGreaterThan(0);
    expect(screen.getByLabelText('Status')).toHaveValue('CLOSED');
  });
});

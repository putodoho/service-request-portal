import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HttpResponse, http } from 'msw';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { server } from '../../../mocks/server';
import { CreateRequestPage } from './CreateRequestPage';

function DetailProbe() {
  const { requestId } = useParams();
  return <p>detail page for {requestId}</p>;
}

function renderCreatePage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/requests/new']}>
        <Routes>
          <Route path="/requests/new" element={<CreateRequestPage />} />
          <Route path="/requests/:requestId" element={<DetailProbe />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/Title/), 'Printer offline in head office');
  await user.type(
    screen.getByLabelText(/Description/),
    'The shared printer on floor 2 stopped responding this morning.',
  );
  await user.type(screen.getByLabelText(/Category/), 'Hardware');
  await user.selectOptions(screen.getByLabelText(/Priority/), 'HIGH');
  await user.type(screen.getByLabelText(/Requester name/), 'Maria Costa');
  await user.type(
    screen.getByLabelText(/Requester email/),
    'maria.costa@example.com',
  );
}

describe('CreateRequestPage', () => {
  it('shows client-side validation errors without calling the API', async () => {
    const user = userEvent.setup();
    renderCreatePage();

    await user.type(screen.getByLabelText(/Title/), 'Hi');
    await user.type(screen.getByLabelText(/Requester email/), 'invalid-email');
    await user.click(screen.getByRole('button', { name: 'Submit request' }));

    expect(
      await screen.findByText('Title must be at least 3 characters long.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument();
    expect(
      screen.getByText('Description must be at least 10 characters long.'),
    ).toBeInTheDocument();
    // Still on the form page.
    expect(
      screen.getByRole('heading', { name: 'Create new request' }),
    ).toBeInTheDocument();
  });

  it('creates a request and navigates to its detail page', async () => {
    const user = userEvent.setup();
    renderCreatePage();

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Submit request' }));

    // The mock assigns REQ-1046 (seed has 45 requests up to REQ-1045).
    expect(await screen.findByText('detail page for REQ-1046')).toBeInTheDocument();
  });

  it('maps a server-side 422 back onto the offending field', async () => {
    const user = userEvent.setup();
    renderCreatePage();

    server.use(
      http.post('/api/requests', () =>
        HttpResponse.json(
          {
            type: 'https://api.example.test/problems/validation-error',
            title: 'Validation failed',
            status: 422,
            detail: 'The submitted service request contains invalid fields.',
            errors: { title: ['Title contains a banned word.'] },
          },
          { status: 422, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Submit request' }));

    expect(
      await screen.findByText('Title contains a banned word.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Create new request' }),
    ).toBeInTheDocument();
  });
});

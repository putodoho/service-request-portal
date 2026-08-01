import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { ServiceRequest } from '../../../types/domain';
import { RequestsTable } from './RequestsTable';
import { RequestCards } from './RequestCards';

const SAMPLE: ServiceRequest[] = [
  {
    id: 'REQ-1001',
    title: 'Unable to access dashboard',
    description: 'Getting a 403 on load.',
    category: 'Access',
    priority: 'HIGH',
    status: 'OPEN',
    requesterName: 'Alice Johnson',
    requesterEmail: 'alice.johnson@example.com',
    createdAt: '2026-02-10T08:15:00Z',
    updatedAt: '2026-02-10T08:15:00Z',
    version: 1,
  },
];

function renderWithRouter(ui: React.ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('RequestsTable', () => {
  it('renders one row per request with a link to its detail page', () => {
    renderWithRouter(<RequestsTable items={SAMPLE} />);

    const link = screen.getByRole('link', { name: 'Unable to access dashboard' });
    expect(link).toHaveAttribute('href', '/requests/REQ-1001');
    expect(
      within(screen.getByRole('table')).getByText('Alice Johnson'),
    ).toBeInTheDocument();
    expect(screen.getByText('Open')).toBeInTheDocument();
    expect(screen.getByText('High')).toBeInTheDocument();
  });
});

describe('RequestCards', () => {
  it('renders one card per request with a link to its detail page', () => {
    renderWithRouter(<RequestCards items={SAMPLE} />);

    const link = screen.getByRole('link', { name: /Unable to access dashboard/ });
    expect(link).toHaveAttribute('href', '/requests/REQ-1001');
    expect(within(link).getByText('Open')).toBeInTheDocument();
    expect(within(link).getByText('High')).toBeInTheDocument();
  });
});

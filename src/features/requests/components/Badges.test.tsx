import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusBadge } from './StatusBadge';
import { PriorityBadge } from './PriorityBadge';

describe('StatusBadge', () => {
  it('renders a human-readable label for every status', () => {
    render(
      <>
        <StatusBadge status="OPEN" />
        <StatusBadge status="IN_PROGRESS" />
        <StatusBadge status="RESOLVED" />
        <StatusBadge status="CLOSED" />
      </>,
    );
    expect(screen.getByText('Open')).toBeInTheDocument();
    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('Resolved')).toBeInTheDocument();
    expect(screen.getByText('Closed')).toBeInTheDocument();
    // The raw contract value never leaks into the rendered text.
    expect(screen.queryByText('IN_PROGRESS')).not.toBeInTheDocument();
  });
});

describe('PriorityBadge', () => {
  it('renders a human-readable label for every priority', () => {
    render(
      <>
        <PriorityBadge priority="LOW" />
        <PriorityBadge priority="MEDIUM" />
        <PriorityBadge priority="HIGH" />
        <PriorityBadge priority="CRITICAL" />
      </>,
    );
    expect(screen.getByText('Low')).toBeInTheDocument();
    expect(screen.getByText('Medium')).toBeInTheDocument();
    expect(screen.getByText('High')).toBeInTheDocument();
    expect(screen.getByText('Critical')).toBeInTheDocument();
    expect(screen.queryByText('CRITICAL')).not.toBeInTheDocument();
  });
});

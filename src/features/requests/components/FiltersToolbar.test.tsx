import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { ListParams } from '../hooks/useListParams';
import { FiltersToolbar } from './FiltersToolbar';

const BASE_PARAMS: ListParams = {
  search: '',
  status: '',
  priority: '',
  sort: '-createdAt',
  page: 1,
};

function renderToolbar(params: ListParams = BASE_PARAMS, activeFilterCount = 0) {
  const onChange = vi.fn();
  render(
    <MemoryRouter>
      <FiltersToolbar
        params={params}
        activeFilterCount={activeFilterCount}
        onChange={onChange}
      />
    </MemoryRouter>,
  );
  return { onChange };
}

describe('FiltersToolbar', () => {
  it('debounces search input before calling onChange', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({
      delay: null,
      advanceTimers: vi.advanceTimersByTime,
    });
    const { onChange } = renderToolbar();

    await user.type(screen.getByRole('searchbox'), 'alice');
    expect(onChange).not.toHaveBeenCalled();

    vi.advanceTimersByTime(300);
    expect(onChange).toHaveBeenLastCalledWith({ search: 'alice' });
    vi.useRealTimers();
  });

  it('calls onChange immediately when a select changes', async () => {
    const user = userEvent.setup();
    const { onChange } = renderToolbar();

    await user.selectOptions(screen.getByLabelText('Status'), 'OPEN');
    expect(onChange).toHaveBeenCalledWith({ status: 'OPEN' });
  });

  it('shows the active filter count and toggles the mobile filter panel', async () => {
    const user = userEvent.setup();
    renderToolbar(BASE_PARAMS, 2);

    const toggle = screen.getByRole('button', { name: /Filters/ });
    expect(toggle).toHaveTextContent('2');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  it('links the "New request" action to the create-request route', () => {
    renderToolbar();
    expect(screen.getByRole('link', { name: '+ New request' })).toHaveAttribute(
      'href',
      '/requests/new',
    );
  });
});

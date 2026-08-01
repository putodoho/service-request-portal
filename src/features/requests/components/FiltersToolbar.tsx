import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ListParams } from '../hooks/useListParams';

interface FiltersToolbarProps {
  params: ListParams;
  activeFilterCount: number;
  onChange: (patch: Partial<ListParams>) => void;
}

const SEARCH_DEBOUNCE_MS = 300;

export function FiltersToolbar({
  params,
  activeFilterCount,
  onChange,
}: FiltersToolbarProps) {
  const searchId = useId();
  const statusId = useId();
  const priorityId = useId();
  const sortId = useId();
  const [searchInput, setSearchInput] = useState(params.search);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Keep the input in sync when the URL changes externally (back/forward).
  useEffect(() => {
    setSearchInput(params.search);
  }, [params.search]);

  // Debounced search: write to the URL 300ms after the user stops typing.
  useEffect(() => {
    if (searchInput === params.search) return;
    const handle = setTimeout(
      () => onChange({ search: searchInput }),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(handle);
  }, [searchInput, params.search, onChange]);

  const selects = (
    <>
      <div className="flex flex-col gap-1">
        <label
          htmlFor={statusId}
          className="text-xs font-medium text-slate-600 sm:sr-only"
        >
          Status
        </label>
        <select
          id={statusId}
          value={params.status}
          onChange={(e) =>
            onChange({ status: e.target.value as ListParams['status'] })
          }
          className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm"
        >
          <option value="">Status: All</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="CLOSED">Closed</option>
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label
          htmlFor={priorityId}
          className="text-xs font-medium text-slate-600 sm:sr-only"
        >
          Priority
        </label>
        <select
          id={priorityId}
          value={params.priority}
          onChange={(e) =>
            onChange({ priority: e.target.value as ListParams['priority'] })
          }
          className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm"
        >
          <option value="">Priority: All</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
          <option value="CRITICAL">Critical</option>
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label
          htmlFor={sortId}
          className="text-xs font-medium text-slate-600 sm:sr-only"
        >
          Sort
        </label>
        <select
          id={sortId}
          value={params.sort}
          onChange={(e) => onChange({ sort: e.target.value as ListParams['sort'] })}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm"
        >
          <option value="-createdAt">Sort: Newest first</option>
          <option value="createdAt">Sort: Oldest first</option>
          <option value="-priority">Sort: Highest priority</option>
          <option value="priority">Sort: Lowest priority</option>
        </select>
      </div>
    </>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 sm:max-w-xs">
          <label htmlFor={searchId} className="sr-only">
            Search by title or requester
          </label>
          <input
            id={searchId}
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by title or requester…"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400"
          />
        </div>

        <div className="hidden items-center gap-3 sm:flex">{selects}</div>

        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          aria-expanded={mobileOpen}
          className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 sm:hidden"
        >
          Filters
          {activeFilterCount > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white">
              {activeFilterCount}
            </span>
          )}
        </button>

        <Link
          to="/requests/new"
          className="ml-auto rounded-md bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          + New request
        </Link>
      </div>

      {mobileOpen && (
        <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:hidden">
          {selects}
        </div>
      )}
    </div>
  );
}

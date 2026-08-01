import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import type {
  ListRequestsQuery,
  ServiceRequestPriority,
  ServiceRequestStatus,
  SortOption,
} from '../../../types/domain';

const STATUS_VALUES: readonly string[] = [
  'OPEN',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
];
const PRIORITY_VALUES: readonly string[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const SORT_VALUES: readonly string[] = [
  'createdAt',
  '-createdAt',
  'updatedAt',
  '-updatedAt',
  'priority',
  '-priority',
];

export interface ListParams {
  search: string;
  status: ServiceRequestStatus | '';
  priority: ServiceRequestPriority | '';
  sort: SortOption;
  page: number;
}

/**
 * The list's entire state lives in the URL query string, so refresh,
 * back/forward and link sharing all work. Invalid values fall back to
 * defaults instead of breaking the page.
 */
export function useListParams(): {
  params: ListParams;
  query: ListRequestsQuery;
  update: (patch: Partial<ListParams>) => void;
  clearFilters: () => void;
  activeFilterCount: number;
} {
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get('search') ?? '';
  const rawStatus = searchParams.get('status') ?? '';
  const rawPriority = searchParams.get('priority') ?? '';
  const rawSort = searchParams.get('sort') ?? '-createdAt';
  const rawPage = Number(searchParams.get('page') ?? '1');

  const params: ListParams = {
    search,
    status: STATUS_VALUES.includes(rawStatus)
      ? (rawStatus as ServiceRequestStatus)
      : '',
    priority: PRIORITY_VALUES.includes(rawPriority)
      ? (rawPriority as ServiceRequestPriority)
      : '',
    sort: SORT_VALUES.includes(rawSort) ? (rawSort as SortOption) : '-createdAt',
    page: Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1,
  };

  const update = useCallback(
    (patch: Partial<ListParams>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          const merged = { ...paramsFrom(prev), ...patch };
          // Any change other than the page itself resets to page 1.
          if (patch.page === undefined) merged.page = 1;

          setOrDelete(next, 'search', merged.search);
          setOrDelete(next, 'status', merged.status);
          setOrDelete(next, 'priority', merged.priority);
          setOrDelete(next, 'sort', merged.sort === '-createdAt' ? '' : merged.sort);
          setOrDelete(next, 'page', merged.page <= 1 ? '' : String(merged.page));
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const clearFilters = useCallback(() => {
    setSearchParams({}, { replace: true });
  }, [setSearchParams]);

  const activeFilterCount =
    (params.search ? 1 : 0) + (params.status ? 1 : 0) + (params.priority ? 1 : 0);

  const query: ListRequestsQuery = {
    ...(params.search ? { search: params.search } : {}),
    ...(params.status ? { status: params.status } : {}),
    ...(params.priority ? { priority: params.priority } : {}),
    sort: params.sort,
    page: params.page,
    pageSize: 10,
  };

  return { params, query, update, clearFilters, activeFilterCount };
}

function paramsFrom(sp: URLSearchParams): ListParams {
  return {
    search: sp.get('search') ?? '',
    status: (sp.get('status') ?? '') as ListParams['status'],
    priority: (sp.get('priority') ?? '') as ListParams['priority'],
    sort: (sp.get('sort') ?? '-createdAt') as SortOption,
    page: Number(sp.get('page') ?? '1') || 1,
  };
}

function setOrDelete(sp: URLSearchParams, key: string, value: string): void {
  if (value) sp.set(key, value);
  else sp.delete(key);
}

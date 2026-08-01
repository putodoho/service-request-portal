import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { ListRequestsQuery } from '../../../types/domain';
import { listRequests } from '../../../shared/api/requests';

/**
 * Server state for the requests list. The full query object is the cache
 * key, so every filter/sort/page combination is cached independently.
 * keepPreviousData avoids a skeleton flash when only the page changes.
 */
export function useRequestsQuery(query: ListRequestsQuery) {
  return useQuery({
    queryKey: ['requests', query],
    queryFn: () => listRequests(query),
    placeholderData: keepPreviousData,
  });
}

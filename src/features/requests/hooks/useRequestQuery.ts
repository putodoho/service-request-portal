import { useQuery } from '@tanstack/react-query';
import { getRequest } from '../../../shared/api/requests';

export function useRequestQuery(id: string) {
  return useQuery({
    queryKey: ['requests', 'detail', id],
    queryFn: () => getRequest(id),
  });
}

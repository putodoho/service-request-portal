import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UpdateServiceRequestStatus } from '../../../types/domain';
import { updateRequestStatus } from '../../../shared/api/requests';

/**
 * Status mutation. On success, both the detail cache and every cached
 * list page are invalidated so the new status shows everywhere.
 */
export function useUpdateStatusMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateServiceRequestStatus) =>
      updateRequestStatus(id, input),
    onSuccess: (updated) => {
      queryClient.setQueryData(['requests', 'detail', id], updated);
      void queryClient.invalidateQueries({ queryKey: ['requests'], exact: false });
    },
  });
}

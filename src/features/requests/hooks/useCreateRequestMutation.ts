import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreateServiceRequest } from '../../../types/domain';
import { createRequest } from '../../../shared/api/requests';

export function useCreateRequestMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateServiceRequest) => createRequest(input),
    onSuccess: (created) => {
      queryClient.setQueryData(['requests', 'detail', created.id], created);
      void queryClient.invalidateQueries({ queryKey: ['requests'], exact: false });
    },
  });
}

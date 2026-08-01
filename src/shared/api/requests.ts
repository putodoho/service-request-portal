import type {
  CreateServiceRequest,
  ListRequestsQuery,
  ServiceRequest,
  ServiceRequestPage,
  UpdateServiceRequestStatus,
} from '../../types/domain';
import { apiFetch } from './client';

/** Typed endpoint functions mirroring the operations in api/openapi.yaml. */

export function listRequests(query: ListRequestsQuery): Promise<ServiceRequestPage> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const qs = params.toString();
  return apiFetch<ServiceRequestPage>(`/requests${qs ? `?${qs}` : ''}`);
}

export function getRequest(id: string): Promise<ServiceRequest> {
  return apiFetch<ServiceRequest>(`/requests/${id}`);
}

export function createRequest(input: CreateServiceRequest): Promise<ServiceRequest> {
  return apiFetch<ServiceRequest>('/requests', { method: 'POST', body: input });
}

export function updateRequestStatus(
  id: string,
  input: UpdateServiceRequestStatus,
): Promise<ServiceRequest> {
  return apiFetch<ServiceRequest>(`/requests/${id}/status`, {
    method: 'PATCH',
    body: input,
  });
}

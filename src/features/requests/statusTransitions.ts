import type { ServiceRequestStatus } from '../../types/domain';

/**
 * Allowed status transitions as defined by the API contract
 * (PATCH /requests/{requestId}/status). CLOSED is terminal.
 */
export const STATUS_TRANSITIONS: Record<
  ServiceRequestStatus,
  readonly ServiceRequestStatus[]
> = {
  OPEN: ['IN_PROGRESS', 'CLOSED'],
  IN_PROGRESS: ['RESOLVED', 'OPEN'],
  RESOLVED: ['CLOSED', 'IN_PROGRESS'],
  CLOSED: [],
} as const;

export function allowedTransitions(
  from: ServiceRequestStatus,
): readonly ServiceRequestStatus[] {
  return STATUS_TRANSITIONS[from];
}

export function canTransition(
  from: ServiceRequestStatus,
  to: ServiceRequestStatus,
): boolean {
  return STATUS_TRANSITIONS[from].includes(to);
}

/** Human-readable labels for UI badges (data layer keeps the raw enum). */
export const STATUS_LABELS: Record<ServiceRequestStatus, string> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

import type { ServiceRequestStatus } from '../../types/domain';

/**
 * Action-oriented labels for each allowed transition, as in the design
 * ("Start progress", "Close request") rather than raw status names.
 */
export const TRANSITION_ACTION_LABELS: Record<string, string> = {
  'OPEN->IN_PROGRESS': 'Start progress',
  'OPEN->CLOSED': 'Close request',
  'IN_PROGRESS->RESOLVED': 'Resolve',
  'IN_PROGRESS->OPEN': 'Return to open',
  'RESOLVED->CLOSED': 'Close request',
  'RESOLVED->IN_PROGRESS': 'Reopen work',
};

export function transitionActionLabel(
  from: ServiceRequestStatus,
  to: ServiceRequestStatus,
): string {
  return TRANSITION_ACTION_LABELS[`${from}->${to}`] ?? to;
}

import type { ServiceRequestPriority } from '../../types/domain';

export { STATUS_LABELS } from './statusTransitions';

/** Human-readable labels for priority badges (data layer keeps the raw enum). */
export const PRIORITY_LABELS: Record<ServiceRequestPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

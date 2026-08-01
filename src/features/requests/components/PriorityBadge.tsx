import type { ServiceRequestPriority } from '../../../types/domain';
import { PRIORITY_LABELS } from '../labels';

const STYLES: Record<ServiceRequestPriority, string> = {
  CRITICAL: 'bg-red-50 text-priority-critical border-red-200',
  HIGH: 'bg-orange-50 text-priority-high border-orange-200',
  MEDIUM: 'bg-blue-50 text-priority-medium border-blue-200',
  LOW: 'bg-slate-100 text-priority-low border-slate-200',
};

export function PriorityBadge({ priority }: { priority: ServiceRequestPriority }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${STYLES[priority]}`}
    >
      {PRIORITY_LABELS[priority]}
    </span>
  );
}

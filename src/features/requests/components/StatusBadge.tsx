import type { ServiceRequestStatus } from '../../../types/domain';
import { STATUS_LABELS } from '../labels';

const STYLES: Record<ServiceRequestStatus, string> = {
  OPEN: 'bg-blue-50 text-status-open border-blue-200',
  IN_PROGRESS: 'bg-amber-50 text-status-progress border-amber-200',
  RESOLVED: 'bg-green-50 text-status-resolved border-green-200',
  CLOSED: 'bg-slate-100 text-status-closed border-slate-200',
};

export function StatusBadge({ status }: { status: ServiceRequestStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

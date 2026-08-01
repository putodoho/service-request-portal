import { Link } from 'react-router-dom';
import type { ServiceRequest } from '../../../types/domain';
import { formatDateTime } from '../../../shared/utils/formatDate';
import { PriorityBadge } from './PriorityBadge';
import { StatusBadge } from './StatusBadge';

/** Desktop view: the table from the design reference. Hidden below `md`. */
export function RequestsTable({ items }: { items: ServiceRequest[] }) {
  return (
    <div className="hidden overflow-x-auto rounded-lg border border-slate-200 bg-white md:block">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 text-xs text-slate-500">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              ID
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Title
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Category
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Priority
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Status
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Requester
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Created
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((request) => (
            <tr key={request.id} className="hover:bg-slate-50">
              <td className="px-4 py-3 font-mono text-xs text-slate-500">
                {request.id}
              </td>
              <td className="px-4 py-3">
                <Link
                  to={`/requests/${request.id}`}
                  className="font-medium text-slate-900 hover:text-brand-700 hover:underline"
                >
                  {request.title}
                </Link>
              </td>
              <td className="px-4 py-3 text-slate-600">{request.category}</td>
              <td className="px-4 py-3">
                <PriorityBadge priority={request.priority} />
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={request.status} />
              </td>
              <td className="px-4 py-3 text-slate-600">{request.requesterName}</td>
              <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                {formatDateTime(request.createdAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
